import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";
import Stripe from "npm:stripe@14";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey, stripe-signature",
};

const PLAN_USER_LIMITS: Record<string, number> = {
  starter: 5,
  professional: 25,
  enterprise: 9999,
};

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    const stripeKey = Deno.env.get("STRIPE_SECRET_KEY");
    const webhookSecret = Deno.env.get("STRIPE_WEBHOOK_SECRET");

    if (!stripeKey || !webhookSecret) {
      return new Response(JSON.stringify({ error: "Stripe not configured" }), {
        status: 503,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const stripe = new Stripe(stripeKey, { apiVersion: "2024-04-10" });
    const sig = req.headers.get("stripe-signature");
    const body = await req.text();

    let event: Stripe.Event;
    try {
      event = await stripe.webhooks.constructEventAsync(body, sig!, webhookSecret);
    } catch (err) {
      return new Response(JSON.stringify({ error: `Webhook signature failed: ${err}` }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const adminClient = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    const getCompanyId = (obj: Stripe.Subscription | Stripe.CheckoutSessionCompletedEvent["data"]["object"]): string | null => {
      if ("metadata" in obj && obj.metadata?.company_id) return obj.metadata.company_id;
      return null;
    };

    switch (event.type) {
      case "checkout.session.completed": {
        const session = event.data.object as Stripe.CheckoutSession;
        const companyId = session.metadata?.company_id;
        const plan = session.metadata?.plan;
        const quantity = parseInt(session.metadata?.quantity ?? "1", 10);

        if (companyId && plan) {
          await adminClient.from("companies").update({
            subscription_plan: plan,
            subscription_status: "active",
            stripe_subscription_id: session.subscription as string,
            max_users: quantity,
            trial_ends_at: null,
          }).eq("id", companyId);
        }
        break;
      }

      case "customer.subscription.updated": {
        const sub = event.data.object as Stripe.Subscription;
        const companyId = getCompanyId(sub);
        const plan = sub.metadata?.plan ?? "starter";
        const quantity = parseInt(sub.metadata?.quantity ?? "1", 10);

        if (companyId) {
          const status = sub.status === "active" ? "active"
            : sub.status === "past_due" ? "past_due"
            : sub.status === "canceled" ? "cancelled"
            : sub.status;

          await adminClient.from("companies").update({
            subscription_status: status,
            subscription_plan: plan,
            stripe_subscription_id: sub.id,
            max_users: quantity,
          }).eq("id", companyId);
        }
        break;
      }

      case "customer.subscription.deleted": {
        const sub = event.data.object as Stripe.Subscription;
        const companyId = getCompanyId(sub);

        if (companyId) {
          await adminClient.from("companies").update({
            subscription_status: "cancelled",
            stripe_subscription_id: null,
          }).eq("id", companyId);
        }
        break;
      }

      case "invoice.payment_failed": {
        const invoice = event.data.object as Stripe.Invoice;
        const customerId = invoice.customer as string;

        const { data: companies } = await adminClient
          .from("companies")
          .select("id")
          .eq("stripe_customer_id", customerId)
          .limit(1);

        if (companies?.[0]) {
          await adminClient.from("companies").update({
            subscription_status: "past_due",
          }).eq("id", companies[0].id);
        }
        break;
      }

      case "invoice.payment_succeeded": {
        const invoice = event.data.object as Stripe.Invoice;
        const customerId = invoice.customer as string;

        const { data: companies } = await adminClient
          .from("companies")
          .select("id")
          .eq("stripe_customer_id", customerId)
          .limit(1);

        if (companies?.[0]) {
          await adminClient.from("companies").update({
            subscription_status: "active",
          }).eq("id", companies[0].id);
        }
        break;
      }

      default:
        break;
    }

    return new Response(JSON.stringify({ received: true }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err) {
    return new Response(JSON.stringify({ error: String(err) }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
