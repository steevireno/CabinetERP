import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";
import Stripe from "npm:stripe@14";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

function decodeJwtPayload(token: string): Record<string, unknown> | null {
  try {
    const parts = token.split(".");
    if (parts.length !== 3) return null;
    const payload = parts[1].replace(/-/g, "+").replace(/_/g, "/");
    const padded = payload + "=".repeat((4 - (payload.length % 4)) % 4);
    return JSON.parse(atob(padded));
  } catch {
    return null;
  }
}

const PLAN_PRICE_IDS: Record<string, string> = {
  starter: Deno.env.get("STRIPE_PRICE_STARTER") ?? "",
  professional: Deno.env.get("STRIPE_PRICE_PROFESSIONAL") ?? Deno.env.get("STRIPE_PRICE_PRO") ?? "",
  enterprise: Deno.env.get("STRIPE_PRICE_ENTERPRISE") ?? "",
};

const PLAN_PRICES: Record<string, number> = {
  starter: 9900,
  professional: 19900,
  enterprise: 39900,
};

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    const stripeKey = Deno.env.get("STRIPE_SECRET_KEY");
    if (!stripeKey) {
      return new Response(
        JSON.stringify({ error: "Stripe is not configured. Please contact support." }),
        { status: 503, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const token = authHeader.slice(7);
    const payload = decodeJwtPayload(token);
    if (!payload?.sub) {
      return new Response(JSON.stringify({ error: "Invalid token" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const userId = payload.sub as string;

    const adminClient = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    const { data: profile } = await adminClient
      .from("profiles")
      .select("*, companies(*)")
      .eq("id", userId)
      .maybeSingle();

    if (!profile?.company_id) {
      return new Response(JSON.stringify({ error: "Company not found" }), {
        status: 404,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const company = profile.companies as Record<string, unknown>;

    if (req.method === "GET") {
      const stripeConnected = !!(company.stripe_customer_id);
      return new Response(
        JSON.stringify({
          plan: company.subscription_plan,
          status: company.subscription_status,
          trial_ends_at: company.trial_ends_at,
          stripe_connected: stripeConnected,
        }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const body = await req.json();
    const { action, plan, quantity, success_url, cancel_url } = body;

    const stripe = new Stripe(stripeKey, { apiVersion: "2024-04-10" });

    if (action === "create_checkout") {
      if (!plan || !PLAN_PRICE_IDS[plan]) {
        return new Response(JSON.stringify({ error: "Invalid plan" }), {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      let customerId = company.stripe_customer_id as string | undefined;

      if (!customerId) {
        const customer = await stripe.customers.create({
          email: (company.billing_email ?? company.email) as string,
          name: company.name as string,
          metadata: { company_id: company.id as string },
        });
        customerId = customer.id;

        await adminClient
          .from("companies")
          .update({ stripe_customer_id: customerId })
          .eq("id", company.id);
      }

      const priceId = PLAN_PRICE_IDS[plan];
      const origin = req.headers.get("origin") ?? "http://localhost:5173";

      const session = await stripe.checkout.sessions.create({
        customer: customerId,
        mode: "subscription",
        line_items: [{ price: priceId, quantity: quantity ?? 1 }],
        success_url: success_url ?? `${origin}/settings?tab=billing&checkout=success`,
        cancel_url: cancel_url ?? `${origin}/settings?tab=billing&checkout=cancelled`,
        metadata: { company_id: company.id as string, plan, quantity: String(quantity ?? 1) },
        subscription_data: {
          metadata: { company_id: company.id as string, plan, quantity: String(quantity ?? 1) },
        },
      });

      return new Response(JSON.stringify({ url: session.url }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (action === "create_portal") {
      const customerId = company.stripe_customer_id as string;
      if (!customerId) {
        return new Response(JSON.stringify({ error: "No billing account found" }), {
          status: 404,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      const origin = req.headers.get("origin") ?? "http://localhost:5173";
      const session = await stripe.billingPortal.sessions.create({
        customer: customerId,
        return_url: `${origin}/settings?tab=billing`,
      });

      return new Response(JSON.stringify({ url: session.url }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    return new Response(JSON.stringify({ error: "Unknown action" }), {
      status: 400,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err) {
    return new Response(JSON.stringify({ error: String(err) }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
