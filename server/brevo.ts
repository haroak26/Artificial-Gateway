import { BrevoClient } from "@getbrevo/brevo";
import { buildEmailChangeTemplate, buildPasswordResetTemplate, buildTwoFactorTemplate, buildVerificationTemplate } from "./emailTemplates";

// ── Config ─────────────────────────────────────────────────────────────────
const API_KEY = process.env.BREVO_API_KEY ?? "";
const CONTACTS_LIST_ID = parseInt(process.env.BREVO_CONTACTS_LIST_ID ?? "0", 10);
const NEWSLETTER_LIST_ID = parseInt(process.env.BREVO_NEWSLETTER_LIST_ID ?? "0", 10);
const SENDER_EMAIL = process.env.BREVO_SENDER_EMAIL ?? "noreply@artificial-gateway.com";
const SENDER_NAME = process.env.BREVO_SENDER_NAME ?? "Artificial Gateway";

function isConfigured(): boolean {
  return Boolean(API_KEY);
}

function getClient() {
  return new BrevoClient({ apiKey: API_KEY });
}

// ── Startup deliverability check ───────────────────────────────────────────
// Pings the Brevo API on boot to confirm:
//   1. The API key works.
//   2. The configured sender email is either a verified sender, or its domain
//      is authenticated in this Brevo account.
// If not, logs a LOUD warning explaining why mail will silently fail to deliver.
// This is the #1 cause of "the app says it sent but no email arrived" issues
// (free-mail-domain senders get DMARC-rejected by every recipient mail server).
export async function verifyBrevoSenderConfig(): Promise<void> {
  if (!isConfigured()) {
    console.warn(
      "[brevo] BREVO_API_KEY is not set — outbound emails (verification, password reset, " +
        "billing notifications, etc.) will only be logged to the console and will NOT be delivered.",
    );
    return;
  }

  const senderDomain = SENDER_EMAIL.split("@")[1]?.toLowerCase() ?? "";
  const FREE_MAIL_DOMAINS = new Set([
    "gmail.com", "googlemail.com", "yahoo.com", "yahoo.co.uk", "ymail.com",
    "hotmail.com", "hotmail.co.uk", "outlook.com", "live.com", "msn.com",
    "icloud.com", "me.com", "mac.com", "aol.com", "protonmail.com", "proton.me",
    "gmx.com", "gmx.de", "mail.com", "zoho.com", "yandex.com",
  ]);

  try {
    const headers = { "api-key": API_KEY, accept: "application/json" } as const;
    const [sendersRes, domainsRes] = await Promise.all([
      fetch("https://api.brevo.com/v3/senders", { headers }),
      fetch("https://api.brevo.com/v3/senders/domains", { headers }),
    ]);

    if (!sendersRes.ok) {
      console.error(
        `[brevo] CRITICAL: Could not query Brevo (HTTP ${sendersRes.status}). The configured ` +
          `BREVO_API_KEY may be invalid or revoked. Outbound emails will fail.`,
      );
      return;
    }

    const senders = (await sendersRes.json()) as { senders?: Array<{ email: string; active: boolean }> };
    const domains = domainsRes.ok
      ? ((await domainsRes.json()) as { domains?: Array<{ domain_name: string; authenticated: boolean }> })
      : { domains: [] };

    const hasVerifiedSender = senders.senders?.some(
      (s) => s.active && s.email.toLowerCase() === SENDER_EMAIL.toLowerCase(),
    );
    const hasAuthenticatedDomain = domains.domains?.some(
      (d) => d.authenticated && d.domain_name.toLowerCase() === senderDomain,
    );

    if (FREE_MAIL_DOMAINS.has(senderDomain)) {
      console.error(
        `\n[brevo] ============================================================\n` +
          `[brevo] CRITICAL EMAIL DELIVERABILITY PROBLEM\n` +
          `[brevo] ============================================================\n` +
          `[brevo] BREVO_SENDER_EMAIL is set to "${SENDER_EMAIL}".\n` +
          `[brevo] You CANNOT reliably send transactional email "From:" a free\n` +
          `[brevo] mail domain (${senderDomain}). Brevo will accept the API call\n` +
          `[brevo] and report success, but Gmail / Outlook / Yahoo / Apple Mail\n` +
          `[brevo] enforce DMARC=reject on these domains and will silently drop\n` +
          `[brevo] every message. This is exactly why "emails say sent but never\n` +
          `[brevo] arrive in the inbox".\n` +
          `[brevo]\n` +
          `[brevo] FIX: In your Brevo dashboard add and verify a domain you own\n` +
          `[brevo] (e.g. getstatfolio.com), publish the SPF + DKIM DNS records Brevo\n` +
          `[brevo] gives you, then set BREVO_SENDER_EMAIL=noreply@getstatfolio.com\n` +
          `[brevo] (or similar) and BREVO_SENDER_NAME=Statfolio.\n` +
          `[brevo] ============================================================\n`,
      );
      return;
    }

    if (!hasVerifiedSender && !hasAuthenticatedDomain) {
      console.error(
        `\n[brevo] ============================================================\n` +
          `[brevo] CRITICAL EMAIL DELIVERABILITY PROBLEM\n` +
          `[brevo] ============================================================\n` +
          `[brevo] BREVO_SENDER_EMAIL="${SENDER_EMAIL}" is NOT a verified sender\n` +
          `[brevo] in this Brevo account, and "${senderDomain}" is NOT an\n` +
          `[brevo] authenticated domain. Brevo will reject sends, or recipients\n` +
          `[brevo] will silently drop them via DMARC.\n` +
          `[brevo]\n` +
          `[brevo] FIX: Either (a) verify "${SENDER_EMAIL}" in Brevo > Senders,\n` +
          `[brevo] or (b) authenticate "${senderDomain}" in Brevo > Senders >\n` +
          `[brevo] Domains by publishing the SPF + DKIM DNS records it shows you.\n` +
          `[brevo] ============================================================\n`,
      );
      return;
    }

    if (hasAuthenticatedDomain) {
      console.log(
        `[brevo] Sender check OK — "${SENDER_EMAIL}" is on authenticated domain "${senderDomain}".`,
      );
    } else {
      console.log(`[brevo] Sender check OK — "${SENDER_EMAIL}" is a verified sender.`);
    }
  } catch (err) {
    console.error("[brevo] Sender verification check failed (non-fatal):", err);
  }
}

// ── Contact management ────────────────────────────────────────────────────
export async function addContactToBrevo(
  email: string,
  opts: { firstName?: string; username?: string; subscribeNewsletter?: boolean } = {},
): Promise<void> {
  if (!isConfigured()) {
    console.log(`[brevo] Not configured — skipping addContact for ${email}`);
    return;
  }
  try {
    const client = getClient();
    const listIds: number[] = [];
    if (CONTACTS_LIST_ID) listIds.push(CONTACTS_LIST_ID);
    if (opts.subscribeNewsletter && NEWSLETTER_LIST_ID) listIds.push(NEWSLETTER_LIST_ID);

    await client.contacts.createContact({
      email,
      listIds,
      attributes: {
        FIRSTNAME: opts.firstName ?? "",
        USERNAME: opts.username ?? "",
      },
      updateEnabled: true,
    });
    console.log(`[brevo] Contact added/updated: ${email}`);
  } catch (err: any) {
    if (err?.body?.code === "duplicate_parameter" || err?.response?.body?.code === "duplicate_parameter") {
      console.log(`[brevo] Contact already exists (duplicate_parameter), skipping`);
      return;
    }
    console.error("[brevo] addContact error:", err?.body ?? err?.message ?? err);
  }
}

export async function removeContactFromNewsletter(email: string): Promise<void> {
  if (!isConfigured() || !NEWSLETTER_LIST_ID) {
    console.log(`[brevo] Not configured — skipping newsletter unsubscribe for ${email}`);
    return;
  }
  try {
    const client = getClient();
    await client.contacts.removeContactFromList({ listId: NEWSLETTER_LIST_ID, body: { emails: [email] } });
    console.log(`[brevo] Removed ${email} from newsletter list`);
  } catch (err: any) {
    console.error("[brevo] removeFromNewsletter error:", err?.body ?? err?.message ?? err);
  }
}

export async function addContactToNewsletter(email: string): Promise<void> {
  if (!isConfigured() || !NEWSLETTER_LIST_ID) {
    console.log(`[brevo] Not configured — skipping newsletter subscribe for ${email}`);
    return;
  }
  try {
    const client = getClient();
    await client.contacts.addContactToList({ listId: NEWSLETTER_LIST_ID, body: { emails: [email] } });
    console.log(`[brevo] Added ${email} to newsletter list`);
  } catch (err: any) {
    console.error("[brevo] addToNewsletter error:", err?.body ?? err?.message ?? err);
  }
}

export async function deleteContactFromBrevo(email: string): Promise<void> {
  if (!isConfigured()) return;
  try {
    const client = getClient();
    await client.contacts.deleteContact({ identifier: email });
    console.log(`[brevo] Contact deleted from Brevo: ${email}`);
  } catch (err: any) {
    console.error("[brevo] deleteContact error:", err?.body ?? err?.message ?? err);
  }
}

// Migrate a contact to a new email address.
// Brevo uses email as the primary identifier so there's no single "rename" API.
// Strategy: fetch which lists the old contact is on, create new contact on the
// same lists, then delete the old one. All failures are logged but non-fatal.
export async function updateBrevoContactEmail(
  oldEmail: string,
  newEmail: string,
  opts: { firstName?: string; username?: string } = {},
): Promise<void> {
  if (!isConfigured()) {
    console.log(`[brevo] Not configured — skipping email migration ${oldEmail} → ${newEmail}`);
    return;
  }
  try {
    const client = getClient();

    // 1. Fetch the old contact so we can preserve its list memberships.
    let listIds: number[] = [];
    try {
      const info = await client.contacts.getContactInfo({ identifier: oldEmail });
      const data = info as unknown as { listIds?: number[] };
      listIds = data?.listIds ?? [];
    } catch {
      // Contact might not exist yet — create it fresh on the base list.
      if (CONTACTS_LIST_ID) listIds = [CONTACTS_LIST_ID];
    }

    // 2. Create (or update) contact under the new email, preserving all lists.
    await client.contacts.createContact({
      email: newEmail,
      listIds: listIds.length > 0 ? listIds : CONTACTS_LIST_ID ? [CONTACTS_LIST_ID] : [],
      attributes: {
        FIRSTNAME: opts.firstName ?? "",
        USERNAME: opts.username ?? "",
      },
      updateEnabled: true,
    });
    console.log(`[brevo] Contact created at new email: ${newEmail}`);

    // 3. Delete the old contact so there's no duplicate entry.
    try {
      await client.contacts.deleteContact({ identifier: oldEmail });
      console.log(`[brevo] Old contact removed: ${oldEmail}`);
    } catch (err: any) {
      console.error(`[brevo] Could not remove old contact ${oldEmail}:`, err?.body ?? err?.message ?? err);
    }
  } catch (err: any) {
    console.error("[brevo] updateContactEmail error:", err?.body ?? err?.message ?? err);
  }
}

// ── Email sending ──────────────────────────────────────────────────────────
async function sendTransactionalEmail(to: string, subject: string, htmlContent: string, textContent: string): Promise<void> {
  if (!isConfigured()) {
    console.log(`[brevo] Not configured. Email to ${to} — Subject: ${subject}`);
    console.log(`[brevo] Text preview: ${textContent.slice(0, 200)}`);
    return;
  }
  try {
    const client = getClient();
    await client.transactionalEmails.sendTransacEmail({
      sender: { name: SENDER_NAME, email: SENDER_EMAIL },
      to: [{ email: to }],
      subject,
      htmlContent,
      textContent,
    });
    console.log(`[brevo] Sent "${subject}" to ${to}`);
  } catch (err: any) {
    console.error("[brevo] sendEmail error:", err?.body ?? err?.message ?? err);
    throw err;
  }
}

// ── HTML email base template ───────────────────────────────────────────────
function wrapHtml(body: string): string {
  return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
</head>
<body style="margin:0;padding:0;background:#f6f8fc;font-family:Inter,ui-sans-serif,system-ui,-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;color:#0f172a">
<table width="100%" cellpadding="0" cellspacing="0" style="background:#f6f8fc;padding:40px 16px">
  <tr><td align="center">
    <table width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border-radius:24px;border:1px solid #e2e8f0;overflow:hidden;box-shadow:0 20px 50px rgba(15,23,42,0.08)">
      <tr><td style="padding:28px 32px;background:linear-gradient(135deg,#eff6ff 0%,#ffffff 55%,#f8fbff 100%);border-bottom:1px solid #e2e8f0">
        <table cellpadding="0" cellspacing="0" role="presentation">
          <tr>
            <td style="width:36px;height:36px;border-radius:12px;background:#ffffff;border:1px solid #dbeafe;vertical-align:middle;text-align:center;overflow:hidden">
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
                <path d="M2 20 L6 15.5 L10 11.5 L14.5 8 L20 4.5 L20 22 L2 22 Z" fill="#0F172A" fill-opacity="0.12" />
                <path d="M2 20 L6 15.5 L10 11.5 L14.5 8 L20 4.5" stroke="#0079F2" stroke-width="2.75" stroke-linecap="round" stroke-linejoin="round" />
                <circle cx="20" cy="4.5" r="2.5" fill="#0079F2" />
                <line x1="2" y1="22" x2="22" y2="22" stroke="#0079F2" stroke-width="1.5" stroke-linecap="round" stroke-opacity="0.18" />
              </svg>
            </td>
            <td style="padding-left:12px;vertical-align:middle">
              <div style="font-size:18px;font-weight:800;letter-spacing:-0.03em;color:#0f172a">Statfolio</div>
              <div style="font-size:12px;color:#64748b;margin-top:2px">Privacy-first analytics for founders</div>
            </td>
          </tr>
        </table>
      </td></tr>
      <tr><td style="padding:32px">
        ${body}
      </td></tr>
      <tr><td style="padding:16px 32px 28px;border-top:1px solid #e2e8f0;background:#ffffff">
        <p style="margin:0;color:#64748b;font-size:12px;line-height:1.6">You received this email because you have a Statfolio account.<br>
        <a href="https://getstatfolio.com/account" style="color:#0079F2;text-decoration:none">Manage email preferences</a> · <a href="https://getstatfolio.com" style="color:#0079F2;text-decoration:none">getstatfolio.com</a></p>
      </td></tr>
    </table>
  </td></tr>
</table>
</body>
</html>`;
}

function btn(href: string, label: string): string {
  return `<a href="${href}" style="display:inline-block;background:#0079F2;color:#ffffff;font-size:14px;font-weight:700;padding:12px 22px;border-radius:12px;text-decoration:none;margin-top:8px;box-shadow:0 10px 24px rgba(0,121,242,0.18)">${label}</a>`;
}

function h1(text: string): string {
  return `<h2 style="color:#0f172a;font-size:26px;line-height:1.2;font-weight:800;letter-spacing:-0.04em;margin:0 0 12px">${text}</h2>`;
}

function p(text: string): string {
  return `<p style="color:#475569;font-size:15px;line-height:1.75;margin:0 0 16px">${text}</p>`;
}

function divider(): string {
  return `<hr style="border:none;border-top:1px solid #e2e8f0;margin:28px 0">`;
}

function highlight(label: string, value: string): string {
  return `<div style="background:#f8fbff;border:1px solid #dbeafe;border-radius:12px;padding:16px;margin:16px 0">
    <p style="color:#64748b;font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:0.06em;margin:0 0 4px">${label}</p>
    <p style="color:#0f172a;font-size:16px;font-weight:700;margin:0">${value}</p>
  </div>`;
}

// ── Specific emails ────────────────────────────────────────────────────────

export async function sendWelcomeEmail(to: string, displayName: string): Promise<void> {
  const name = displayName || "there";
  const html = wrapHtml(`
    ${h1(`Welcome to Statfolio, ${name}! 🎉`)}
    ${p("You're all set up. Statfolio gives you real-time, privacy-first analytics so you know exactly what's driving growth on your site.")}
    ${p("Here's what to do next:")}
    <ol style="color:#6b7280;font-size:14px;line-height:2;padding-left:20px;margin:0 0 20px">
      <li>Add your website domain in the dashboard</li>
      <li>Install the tracking snippet on your site</li>
      <li>Watch live visitors arrive in real time</li>
    </ol>
    ${btn("https://getstatfolio.com/dashboard", "Go to your dashboard")}
    ${divider()}
    ${p("If you have any questions, just reply to this email — we read every one.")}
  `);
  const text = `Welcome to Statfolio, ${name}!\n\nYou're all set. Head to your dashboard to add your site and install the tracking snippet.\n\nhttps://getstatfolio.com/dashboard\n\nIf you need help, just reply to this email.\n\n— The Statfolio team`;
  await sendTransactionalEmail(to, `Welcome to Statfolio, ${name}!`, html, text);
}

export async function sendVerificationEmailBrevo(to: string, token: string, baseUrl: string): Promise<void> {
  const link = `${baseUrl}/api/me/verify-email?token=${token}`;
  const { html, text } = buildVerificationTemplate(link);
  await sendTransactionalEmail(to, "Verify your Statfolio email address", html, text);
}

export async function sendPasswordResetEmailBrevo(to: string, token: string, baseUrl: string): Promise<void> {
  const link = `${baseUrl}/auth/reset-password?token=${token}`;
  const { html, text } = buildPasswordResetTemplate(link);
  await sendTransactionalEmail(to, "Reset your Statfolio password", html, text);
}

export async function sendEmailChangeVerificationBrevo(to: string, token: string, baseUrl: string): Promise<void> {
  const link = `${baseUrl}/api/me/verify-email-change?token=${token}`;
  const { html, text } = buildEmailChangeTemplate(link);
  await sendTransactionalEmail(to, "Confirm your new Statfolio email address", html, text);
}


export async function sendTwoFactorEmailBrevo(to: string, code: string, challengeId: string, token: string, baseUrl: string): Promise<void> {
  const link = `${baseUrl}/api/login/verify-link?challengeId=${encodeURIComponent(challengeId)}&token=${encodeURIComponent(token)}`;
  const { html, text } = buildTwoFactorTemplate(link, code);
  await sendTransactionalEmail(to, "Your Statfolio verification code", html, text);
}
export async function sendAccountDeletedEmail(to: string, displayName: string): Promise<void> {
  const name = displayName || "there";
  const html = wrapHtml(`
    ${h1("Your account has been deleted")}
    ${p(`Hi ${name}, your Statfolio account and all associated data have been permanently deleted as requested.`)}
    ${p("Your analytics data, workspaces, and integrations have been removed from our systems.")}
    ${divider()}
    ${p("If this was a mistake or you ever want to come back, you're always welcome to create a new account.")}
    ${btn("https://getstatfolio.com", "Create a new account")}
    <p style="color:#9ca3af;font-size:12px;margin-top:16px">If you didn't request this deletion, contact us immediately at support@getstatfolio.com.</p>
  `);
  const text = `Hi ${name},\n\nYour Statfolio account has been permanently deleted.\n\nIf this was a mistake, contact us at support@getstatfolio.com.\n\n— The Statfolio team`;
  await sendTransactionalEmail(to, "Your Statfolio account has been deleted", html, text);
}

export async function sendSubscriptionStartedEmail(to: string, displayName: string, plan: string): Promise<void> {
  const name = displayName || "there";
  const planLabel = plan.charAt(0).toUpperCase() + plan.slice(1);
  const html = wrapHtml(`
    ${h1(`You're now on the ${planLabel} plan 🚀`)}
    ${p(`Hi ${name}, thank you for subscribing! Your Statfolio ${planLabel} plan is now active.`)}
    ${highlight("Your plan", planLabel)}
    ${p("You now have access to all the features included in your plan. Head to your dashboard to explore.")}
    ${btn("https://getstatfolio.com/dashboard", "Go to dashboard")}
    ${divider()}
    ${p("To manage your subscription, invoices, or payment method, visit the billing portal from your account settings.")}
  `);
  const text = `Hi ${name},\n\nThank you for subscribing to the Statfolio ${planLabel} plan!\n\nGo to your dashboard: https://getstatfolio.com/dashboard\n\n— The Statfolio team`;
  await sendTransactionalEmail(to, `Welcome to Statfolio ${planLabel}!`, html, text);
}

export async function sendSubscriptionEndingEmail(to: string, displayName: string, endDate: string): Promise<void> {
  const name = displayName || "there";
  const html = wrapHtml(`
    ${h1("Your subscription is ending")}
    ${p(`Hi ${name}, we wanted to let you know your Statfolio subscription will end on <strong>${endDate}</strong>.`)}
    ${p("After that date your account will move to the free plan. Your data will be preserved — you just won't have access to paid features.")}
    ${btn("https://getstatfolio.com/account", "Manage subscription")}
    ${divider()}
    ${p("If you believe this is a mistake or need help, just reply to this email.")}
  `);
  const text = `Hi ${name},\n\nYour Statfolio subscription ends on ${endDate}. After that your account moves to the free plan. Your data is preserved.\n\nManage your subscription: https://getstatfolio.com/account\n\n— The Statfolio team`;
  await sendTransactionalEmail(to, "Your Statfolio subscription is ending", html, text);
}

export async function sendAchievementEmail(
  to: string,
  displayName: string,
  achievement: "first_visitor" | "hundred_visitors" | "first_goal",
): Promise<void> {
  const name = displayName || "there";

  const ACHIEVEMENTS: Record<typeof achievement, { subject: string; headline: string; body: string; emoji: string }> = {
    first_visitor: {
      emoji: "👀",
      subject: "You got your first visitor!",
      headline: "Your first visitor just landed!",
      body: `Someone just visited your site for the first time — your analytics are working perfectly. Keep building!`,
    },
    hundred_visitors: {
      emoji: "🎯",
      subject: "100 visitors milestone!",
      headline: "100 visitors and counting!",
      body: `Congratulations! Your site has now received 100 unique visitors. That's a real milestone — keep up the great work.`,
    },
    first_goal: {
      emoji: "✅",
      subject: "First goal completed!",
      headline: "A visitor just hit your goal!",
      body: `A visitor completed one of your tracking goals for the first time. Your conversion tracking is live and working.`,
    },
  };

  const a = ACHIEVEMENTS[achievement];
  const html = wrapHtml(`
    <p style="font-size:36px;margin:0 0 8px">${a.emoji}</p>
    ${h1(a.headline)}
    ${p(`Hi ${name}, ${a.body}`)}
    ${btn("https://getstatfolio.com/dashboard", "View in dashboard")}
  `);
  const text = `Hi ${name},\n\n${a.body}\n\nView your dashboard: https://getstatfolio.com/dashboard\n\n— The Statfolio team`;
  await sendTransactionalEmail(to, a.subject, html, text);
}

export async function sendUsageAlertEmail(
  to: string,
  displayName: string,
  metric: string,
  value: number,
  limit: number,
): Promise<void> {
  const name = displayName || "there";
  const pct = Math.round((value / limit) * 100);
  const html = wrapHtml(`
    ${h1("Usage limit approaching")}
    ${p(`Hi ${name}, you've used <strong>${pct}%</strong> of your monthly <strong>${metric}</strong> allowance.`)}
    ${highlight("Usage", `${value.toLocaleString()} / ${limit.toLocaleString()} ${metric}`)}
    ${p("Upgrade your plan to ensure uninterrupted tracking.")}
    ${btn("https://getstatfolio.com/account", "Upgrade plan")}
    ${divider()}
    ${p("You'll only receive this alert once per billing period.")}
  `);
  const text = `Hi ${name},\n\nYou've used ${pct}% of your ${metric} allowance (${value} / ${limit}).\n\nUpgrade: https://getstatfolio.com/account\n\n— The Statfolio team`;
  await sendTransactionalEmail(to, `Usage alert: ${pct}% of ${metric} used`, html, text);
}
