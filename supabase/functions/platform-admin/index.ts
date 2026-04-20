import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS, PATCH",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

function getSegments(req: Request): string[] {
  const url = new URL(req.url);
  const parts = url.pathname.split("/").filter(Boolean);
  const fnIdx = parts.findIndex((p) => p === "platform-admin");
  const relevant = fnIdx === -1 ? parts : parts.slice(fnIdx + 1);
  return relevant;
}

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

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return json({ error: "Unauthorized" }, 401);
    }

    const token = authHeader.slice(7);
    const payload = decodeJwtPayload(token);
    if (!payload || !payload.sub) {
      return json({ error: "Unauthorized" }, 401);
    }

    const userId = payload.sub as string;

    const adminClient = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    const { data: adminCheck } = await adminClient
      .from("platform_admins")
      .select("id")
      .eq("user_id", userId)
      .maybeSingle();

    if (!adminCheck) {
      return json({ error: "Forbidden: not a platform admin" }, 403);
    }

    const method = req.method;
    const segments = getSegments(req);
    const [seg0, seg1, seg2] = segments;

    // GET /companies
    if (method === "GET" && seg0 === "companies" && !seg1) {
      const { data, error } = await adminClient
        .from("company_license_stats")
        .select("*");
      if (error) return json({ error: error.message }, 500);
      return json({ data });
    }

    // GET /company/:id/users
    if (method === "GET" && seg0 === "company" && seg1 && seg2 === "users") {
      const { data, error } = await adminClient
        .from("profiles")
        .select("id,first_name,last_name,email,role,is_active,created_at")
        .eq("company_id", seg1)
        .order("first_name");
      if (error) return json({ error: error.message }, 500);
      return json({ data });
    }

    // GET /company/:id
    if (method === "GET" && seg0 === "company" && seg1 && !seg2) {
      const { data, error } = await adminClient
        .from("companies")
        .select("id,name,email,phone,website,address,city,state,zip")
        .eq("id", seg1)
        .maybeSingle();
      if (error) return json({ error: error.message }, 500);
      return json({ data });
    }

    // PUT /company-license
    if (method === "PUT" && seg0 === "company-license" && !seg1) {
      const body = await req.json();
      const { companyId, max_users, is_active, subscription_plan, subscription_status, trial_ends_at, admin_notes } = body;
      const { error } = await adminClient
        .from("companies")
        .update({ max_users, is_active, subscription_plan, subscription_status, trial_ends_at: trial_ends_at || null, admin_notes })
        .eq("id", companyId);
      if (error) return json({ error: error.message }, 500);
      return json({ success: true });
    }

    // PUT /company/:id
    if (method === "PUT" && seg0 === "company" && seg1 && !seg2) {
      const body = await req.json();
      const { name, email, phone, website, address, city, state, zip } = body;
      const { error } = await adminClient
        .from("companies")
        .update({ name, email, phone, website, address, city, state, zip })
        .eq("id", seg1);
      if (error) return json({ error: error.message }, 500);
      return json({ success: true });
    }

    // PUT /user/:id
    if (method === "PUT" && seg0 === "user" && seg1 && !seg2) {
      const body = await req.json();
      const updates: Record<string, unknown> = {};
      if ("role" in body) updates.role = body.role;
      if ("is_active" in body) updates.is_active = body.is_active;
      const { error } = await adminClient
        .from("profiles")
        .update(updates)
        .eq("id", seg1);
      if (error) return json({ error: error.message }, 500);
      return json({ success: true });
    }

    // PATCH /company-active
    if (method === "PATCH" && seg0 === "company-active" && !seg1) {
      const body = await req.json();
      const { companyId, is_active } = body;
      const { error } = await adminClient
        .from("companies")
        .update({ is_active })
        .eq("id", companyId);
      if (error) return json({ error: error.message }, 500);
      return json({ success: true });
    }

    // DELETE /company/:id
    if (method === "DELETE" && seg0 === "company" && seg1 && !seg2) {
      const companyId = seg1;

      const { data: companyProfiles, error: profilesError } = await adminClient
        .from("profiles")
        .select("id")
        .eq("company_id", companyId);

      if (profilesError) return json({ error: profilesError.message }, 500);

      if (companyProfiles && companyProfiles.length > 0) {
        await Promise.allSettled(
          companyProfiles.map((p) => adminClient.auth.admin.deleteUser(p.id))
        );
        await adminClient.from("profiles").delete().eq("company_id", companyId);
      }

      const { error: deleteError } = await adminClient
        .from("companies")
        .delete()
        .eq("id", companyId);

      if (deleteError) return json({ error: deleteError.message }, 500);
      return json({ success: true });
    }

    return json({ error: "Not found", segments }, 404);
  } catch (err) {
    return json({ error: String(err) }, 500);
  }
});
