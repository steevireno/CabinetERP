import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

function getDaysUntil(dateStr: string): number {
  const end = new Date(dateStr);
  const now = new Date();
  const diff = end.getTime() - now.getTime();
  return Math.ceil(diff / (1000 * 60 * 60 * 24));
}

function formatDate(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
  });
}

function buildEmailHtml(
  type: "3_days" | "1_day" | "expired",
  companyName: string,
  trialEndsAt: string,
  recipientName: string,
): string {
  const endFormatted = formatDate(trialEndsAt);

  if (type === "expired") {
    return `
<!DOCTYPE html>
<html>
<body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; max-width: 600px; margin: 0 auto; padding: 24px; color: #111827;">
  <div style="background: #FEF2F2; border: 1px solid #FECACA; border-radius: 12px; padding: 24px; margin-bottom: 24px;">
    <h2 style="margin: 0 0 8px; color: #DC2626; font-size: 20px;">Your Trial Has Expired</h2>
    <p style="margin: 0; color: #7F1D1D; font-size: 14px;">Your access to ${companyName} is now in read-only mode.</p>
  </div>
  <p style="color: #374151;">Hi ${recipientName},</p>
  <p style="color: #374151;">Your free trial for <strong>${companyName}</strong> expired on <strong>${endFormatted}</strong>.</p>
  <p style="color: #374151;">To restore full access and continue using all features, please upgrade your subscription.</p>
  <div style="margin: 32px 0;">
    <a href="mailto:support@example.com?subject=Upgrade%20from%20trial"
       style="background: #2563EB; color: white; text-decoration: none; padding: 12px 24px; border-radius: 8px; font-weight: 600; font-size: 14px;">
      Contact Us to Upgrade
    </a>
  </div>
  <p style="color: #6B7280; font-size: 13px;">If you have any questions, reply to this email and we'll be happy to help.</p>
</body>
</html>`;
  }

  const daysText = type === "1_day" ? "1 day" : "3 days";
  const urgencyColor = type === "1_day" ? "#F59E0B" : "#D97706";
  const bannerBg = type === "1_day" ? "#FFF7ED" : "#FFFBEB";
  const bannerBorder = type === "1_day" ? "#FED7AA" : "#FDE68A";

  return `
<!DOCTYPE html>
<html>
<body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; max-width: 600px; margin: 0 auto; padding: 24px; color: #111827;">
  <div style="background: ${bannerBg}; border: 1px solid ${bannerBorder}; border-radius: 12px; padding: 24px; margin-bottom: 24px;">
    <h2 style="margin: 0 0 8px; color: ${urgencyColor}; font-size: 20px;">Trial Expiring in ${daysText}</h2>
    <p style="margin: 0; color: #92400E; font-size: 14px;">Your trial for ${companyName} expires on ${endFormatted}.</p>
  </div>
  <p style="color: #374151;">Hi ${recipientName},</p>
  <p style="color: #374151;">This is a reminder that your free trial for <strong>${companyName}</strong> is expiring in <strong>${daysText}</strong> on <strong>${endFormatted}</strong>.</p>
  <p style="color: #374151;">After the trial ends, your account will enter read-only mode. Upgrade now to keep full access to all features.</p>
  <div style="margin: 32px 0;">
    <a href="mailto:support@example.com?subject=Upgrade%20before%20trial%20expires"
       style="background: #2563EB; color: white; text-decoration: none; padding: 12px 24px; border-radius: 8px; font-weight: 600; font-size: 14px;">
      Upgrade Now
    </a>
  </div>
  <p style="color: #6B7280; font-size: 13px;">If you have any questions or need help choosing a plan, just reply to this email.</p>
</body>
</html>`;
}

async function sendEmail(
  adminClient: ReturnType<typeof createClient>,
  toEmail: string,
  toName: string,
  subject: string,
  html: string,
) {
  const { error } = await adminClient.auth.admin.generateLink({
    type: "magiclink",
    email: toEmail,
  });

  await fetch(`${Deno.env.get("SUPABASE_URL")}/functions/v1/resend-email`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ to: toEmail, subject, html }),
  }).catch(() => null);

  console.log(`[trial-notifications] Would send "${subject}" to ${toEmail} (${toName})`);
  return !error;
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    const authHeader = req.headers.get("Authorization") ?? "";
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY") ?? "";
    const providedKey = authHeader.replace("Bearer ", "");

    if (providedKey !== serviceKey && providedKey !== anonKey) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const adminClient = createClient(
      Deno.env.get("SUPABASE_URL")!,
      serviceKey,
    );

    const { data: trialCompanies, error: companiesError } = await adminClient
      .from("companies")
      .select("id, name, email, trial_ends_at")
      .eq("subscription_status", "trial")
      .not("trial_ends_at", "is", null);

    if (companiesError) throw new Error(companiesError.message);

    const results: Array<{ companyId: string; type: string; sent: boolean; skipped?: boolean }> = [];

    for (const company of trialCompanies ?? []) {
      const daysLeft = getDaysUntil(company.trial_ends_at);

      let notificationType: "3_days" | "1_day" | "expired" | null = null;

      if (daysLeft <= 0) {
        notificationType = "expired";
      } else if (daysLeft <= 1) {
        notificationType = "1_day";
      } else if (daysLeft <= 3) {
        notificationType = "3_days";
      }

      if (!notificationType) continue;

      const { data: alreadySent } = await adminClient
        .from("trial_notifications_sent")
        .select("id")
        .eq("company_id", company.id)
        .eq("notification_type", notificationType)
        .maybeSingle();

      if (alreadySent) {
        results.push({ companyId: company.id, type: notificationType, sent: false, skipped: true });
        continue;
      }

      const { data: recipients } = await adminClient
        .from("profiles")
        .select("id, first_name, last_name, email, role")
        .eq("company_id", company.id)
        .in("role", ["owner", "admin"])
        .eq("is_active", true);

      if (!recipients || recipients.length === 0) {
        results.push({ companyId: company.id, type: notificationType, sent: false });
        continue;
      }

      let subject = "";
      if (notificationType === "expired") {
        subject = `Your trial for ${company.name} has expired`;
      } else if (notificationType === "1_day") {
        subject = `Action required: Your ${company.name} trial expires tomorrow`;
      } else {
        subject = `Your ${company.name} trial expires in 3 days`;
      }

      let anySuccess = false;

      for (const recipient of recipients) {
        const recipientName = [recipient.first_name, recipient.last_name].filter(Boolean).join(" ") || "there";
        const html = buildEmailHtml(notificationType, company.name, company.trial_ends_at, recipientName);

        const toEmail = recipient.email || company.email;
        if (!toEmail) continue;

        const sent = await sendEmail(adminClient, toEmail, recipientName, subject, html);
        if (sent) anySuccess = true;
      }

      if (anySuccess || (recipients.length > 0)) {
        await adminClient
          .from("trial_notifications_sent")
          .insert({ company_id: company.id, notification_type: notificationType });
      }

      results.push({ companyId: company.id, type: notificationType, sent: anySuccess });
    }

    return new Response(
      JSON.stringify({ success: true, processed: results.length, results }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  } catch (err) {
    return new Response(
      JSON.stringify({ error: String(err) }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  }
});
