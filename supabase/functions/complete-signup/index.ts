import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

function decodeJwtPayload(token: string): Record<string, unknown> | null {
  try {
    const parts = token.split(".");
    if (parts.length !== 3) return null;
    const payload = parts[1].replace(/-/g, "+").replace(/_/g, "/");
    const padded = payload + "=".repeat((4 - (payload.length % 4)) % 4);
    const decoded = atob(padded);
    return JSON.parse(decoded);
  } catch {
    return null;
  }
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const token = authHeader.slice(7);
    const payload = decodeJwtPayload(token);
    if (!payload || !payload.sub) {
      return new Response(JSON.stringify({ error: "Invalid token" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const userId = payload.sub as string;

    const body = await req.json();
    const { firstName, lastName, companyName, email } = body;

    if (!companyName || !email) {
      return new Response(JSON.stringify({ error: "Missing required fields: companyName, email" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const adminClient = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    const { data: existingProfile } = await adminClient
      .from("profiles")
      .select("id")
      .eq("id", userId)
      .maybeSingle();

    if (existingProfile) {
      const { data: profile } = await adminClient
        .from("profiles")
        .select("*, companies(*)")
        .eq("id", userId)
        .maybeSingle();
      return new Response(JSON.stringify({ profile }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const { data: existingCompany } = await adminClient
      .from("companies")
      .select("id")
      .ilike("name", companyName.trim())
      .maybeSingle();

    if (existingCompany) {
      await adminClient.auth.admin.deleteUser(userId);
      return new Response(
        JSON.stringify({
          error: "COMPANY_EXISTS",
          message:
            "A company with that name already exists. Please contact your company admin to invite you.",
        }),
        {
          status: 409,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    const slug =
      companyName.toLowerCase().replace(/[^a-z0-9]/g, "-").replace(/-+/g, "-") +
      "-" +
      Date.now();

    const trialEndsAt = new Date();
    trialEndsAt.setDate(trialEndsAt.getDate() + 14);

    const { data: company, error: companyError } = await adminClient
      .from("companies")
      .insert({
        name: companyName,
        slug,
        email,
        subscription_status: "trial",
        subscription_plan: (body.plan as string) ?? "starter",
        trial_ends_at: trialEndsAt.toISOString(),
        max_users: 3,
      })
      .select()
      .single();

    if (companyError || !company) {
      await adminClient.auth.admin.deleteUser(userId);
      return new Response(JSON.stringify({ error: companyError?.message ?? "Company creation failed" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const { data: profile, error: profileError } = await adminClient
      .from("profiles")
      .insert({
        id: userId,
        company_id: company.id,
        first_name: firstName ?? "",
        last_name: lastName ?? "",
        email,
        role: "owner",
      })
      .select()
      .single();

    if (profileError || !profile) {
      await adminClient.auth.admin.deleteUser(userId);
      return new Response(JSON.stringify({ error: profileError?.message ?? "Profile creation failed" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    return new Response(JSON.stringify({ profile, company }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err) {
    return new Response(JSON.stringify({ error: String(err) }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
