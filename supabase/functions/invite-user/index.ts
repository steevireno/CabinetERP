import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const userClient = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_ANON_KEY")!,
      { global: { headers: { Authorization: authHeader } } }
    );

    const { data: { user }, error: userError } = await userClient.auth.getUser();
    if (userError || !user) {
      return new Response(JSON.stringify({ error: "Invalid token" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const adminClient = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    const { data: inviterProfile } = await adminClient
      .from("profiles")
      .select("company_id, role")
      .eq("id", user.id)
      .maybeSingle();

    if (!inviterProfile?.company_id) {
      return new Response(JSON.stringify({ error: "You must belong to a company to invite users" }), {
        status: 403,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (!["owner", "admin"].includes(inviterProfile.role)) {
      return new Response(JSON.stringify({ error: "Only owners and admins can invite users" }), {
        status: 403,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const { email, password, firstName, lastName, role } = await req.json();

    const { data: companyData } = await adminClient
      .from("companies")
      .select("max_users, subscription_status")
      .eq("id", inviterProfile.company_id)
      .maybeSingle();

    const { count: activeCount } = await adminClient
      .from("profiles")
      .select("id", { count: "exact", head: true })
      .eq("company_id", inviterProfile.company_id)
      .eq("is_active", true);

    const isTrial = companyData?.subscription_status === "trial";
    const effectiveMax = isTrial ? 3 : (companyData?.max_users ?? 3);

    if (activeCount !== null && activeCount >= effectiveMax) {
      const limitMsg = isTrial
        ? `Trial accounts are limited to 3 users. Upgrade to a paid plan to add more users.`
        : `License limit reached. Your plan allows ${effectiveMax} user${effectiveMax === 1 ? "" : "s"}. Upgrade your plan or purchase additional licenses to add more users.`;
      return new Response(
        JSON.stringify({ error: limitMsg }),
        { status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const { data: newAuthUser, error: signUpError } = await adminClient.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
    });

    if (signUpError || !newAuthUser.user) {
      return new Response(JSON.stringify({ error: signUpError?.message ?? "Failed to create auth user" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const { data: profile, error: profileError } = await adminClient
      .from("profiles")
      .insert({
        id: newAuthUser.user.id,
        company_id: inviterProfile.company_id,
        first_name: firstName,
        last_name: lastName,
        email,
        role: role ?? "viewer",
      })
      .select()
      .single();

    if (profileError || !profile) {
      await adminClient.auth.admin.deleteUser(newAuthUser.user.id);
      return new Response(JSON.stringify({ error: profileError?.message ?? "Profile creation failed" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    return new Response(JSON.stringify({ profile }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err) {
    return new Response(JSON.stringify({ error: String(err) }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
