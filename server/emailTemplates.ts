export type ActionEmailTemplate = {
  html: string;
  text: string;
};

function brandStyles(): string {
  return `
    <style>
      @media (max-width: 600px) {
        .sf-shell { padding: 24px 12px !important; }
        .sf-card { border-radius: 20px !important; }
        .sf-header { padding: 24px !important; }
        .sf-body { padding: 24px !important; }
        .sf-footer { padding: 16px 24px 24px !important; }
        .sf-title { font-size: 24px !important; }
      }
    </style>
  `;
}

function logoSvg(): string {
  return `
    <svg width="28" height="28" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <path d="M2 20 L6 15.5 L10 11.5 L14.5 8 L20 4.5 L20 22 L2 22 Z" fill="#0F172A" fill-opacity="0.12" />
      <path d="M2 20 L6 15.5 L10 11.5 L14.5 8 L20 4.5" stroke="#0079F2" stroke-width="2.75" stroke-linecap="round" stroke-linejoin="round" />
      <circle cx="20" cy="4.5" r="2.5" fill="#0079F2" />
      <line x1="2" y1="22" x2="22" y2="22" stroke="#0079F2" stroke-width="1.5" stroke-linecap="round" stroke-opacity="0.18" />
    </svg>
  `;
}

function wrapHtml(body: string): string {
  return `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
${brandStyles()}
</head>
<body style="margin:0;padding:0;background:#f6f8fc;font-family:Inter,ui-sans-serif,system-ui,-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;color:#0f172a">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#f6f8fc;padding:40px 16px" class="sf-shell">
    <tr>
      <td align="center">
        <table width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border-radius:24px;border:1px solid #e2e8f0;overflow:hidden;box-shadow:0 20px 50px rgba(15,23,42,0.08)" class="sf-card">
          <tr>
            <td style="padding:28px 32px;background:linear-gradient(135deg,#eff6ff 0%,#ffffff 55%,#f8fbff 100%);border-bottom:1px solid #e2e8f0" class="sf-header">
              <table cellpadding="0" cellspacing="0" role="presentation">
                <tr>
                  <td style="width:36px;height:36px;border-radius:12px;background:#ffffff;border:1px solid #dbeafe;vertical-align:middle;text-align:center;overflow:hidden">
                    ${logoSvg()}
                  </td>
                  <td style="padding-left:12px;vertical-align:middle">
                    <div style="font-size:18px;font-weight:800;letter-spacing:-0.03em;color:#0f172a">Statfolio</div>
                    <div style="font-size:12px;color:#64748b;margin-top:2px">Privacy-first analytics for founders</div>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td style="padding:32px" class="sf-body">${body}</td>
          </tr>
          <tr>
            <td style="padding:16px 32px 28px;border-top:1px solid #e2e8f0;background:#ffffff" class="sf-footer">
              <p style="margin:0;color:#64748b;font-size:12px;line-height:1.6">You received this email because you have a Statfolio account.<br><a href="https://getstatfolio.com/account" style="color:#0079F2;text-decoration:none">Manage email preferences</a> · <a href="https://getstatfolio.com" style="color:#0079F2;text-decoration:none">getstatfolio.com</a></p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

function btn(href: string, label: string): string {
  return `<a href="${href}" style="display:inline-block;background:#0079F2;color:#ffffff;font-size:14px;font-weight:700;padding:12px 22px;border-radius:12px;text-decoration:none;margin-top:8px;box-shadow:0 10px 24px rgba(0,121,242,0.18)">${label}</a>`;
}

function h1(text: string): string {
  return `<h2 class="sf-title" style="color:#0f172a;font-size:26px;line-height:1.2;font-weight:800;letter-spacing:-0.04em;margin:0 0 12px">${text}</h2>`;
}

function p(text: string): string {
  return `<p style="color:#475569;font-size:15px;line-height:1.75;margin:0 0 16px">${text}</p>`;
}

function divider(): string {
  return `<hr style="border:none;border-top:1px solid #e2e8f0;margin:28px 0">`;
}

export function buildVerificationTemplate(link: string): ActionEmailTemplate {
  const html = wrapHtml(`
    ${h1("Verify your email address")}
    ${p("Click the button below to verify your email address for Statfolio. This link expires in 24 hours.")}
    ${btn(link, "Verify email address")}
    ${divider()}
    <p style="color:#64748b;font-size:12px;line-height:1.6;margin:0">If you didn't create a Statfolio account, you can ignore this email.</p>
  `);
  const text = `Verify your Statfolio email address\n\nClick the link below to verify your email:\n\n${link}\n\nThis link expires in 24 hours.\n\n— The Statfolio team`;
  return { html, text };
}

export function buildPasswordResetTemplate(link: string): ActionEmailTemplate {
  const html = wrapHtml(`
    ${h1("Reset your password")}
    ${p("We received a request to reset the password for your Statfolio account. Click the button below — this link expires in 1 hour.")}
    ${btn(link, "Reset my password")}
    ${divider()}
    <p style="color:#64748b;font-size:12px;line-height:1.6;margin:0">If you didn't request a password reset, you can safely ignore this email. Your password won't change.</p>
  `);
  const text = `Reset your Statfolio password\n\n${link}\n\nThis link expires in 1 hour. If you didn't request this, ignore this email.\n\n— The Statfolio team`;
  return { html, text };
}

export function buildEmailChangeTemplate(link: string): ActionEmailTemplate {
  const html = wrapHtml(`
    ${h1("Confirm your new email address")}
    ${p("Click the button below to confirm this as the new email address for your Statfolio account. This link expires in 24 hours.")}
    ${btn(link, "Confirm new email")}
    ${divider()}
    <p style="color:#64748b;font-size:12px;line-height:1.6;margin:0">If you didn't request this change, please <a href="https://getstatfolio.com/account" style="color:#0079F2;text-decoration:none">secure your account</a> immediately.</p>
  `);
  const text = `Confirm your new Statfolio email address\n\n${link}\n\nExpires in 24 hours.\n\n— The Statfolio team`;
  return { html, text };
}

export function buildTwoFactorTemplate(link: string, code: string): ActionEmailTemplate {
  const html = wrapHtml(`
    ${h1("Your login verification code")}
    ${p("Use the code below to finish signing in to Statfolio. This code expires in 10 minutes.")}
    <div style="display:inline-block;padding:12px 16px;border:1px solid #dbeafe;border-radius:12px;background:#f8fbff;margin-bottom:8px">
      <span style="font-size:28px;letter-spacing:0.22em;font-weight:800;color:#0079F2">${code}</span>
    </div>
    ${p("Or verify instantly with the secure button below.")}
    ${btn(link, "Verify sign in")}
    ${divider()}
    <p style="color:#64748b;font-size:12px;line-height:1.6;margin:0">If this wasn't you, change your password immediately and review account activity.</p>
  `);
  const text = `Statfolio login verification\n\nCode: ${code}\n\nOr verify instantly: ${link}\n\nThis code expires in 10 minutes.\n\n— The Statfolio team`;
  return { html, text };
}
