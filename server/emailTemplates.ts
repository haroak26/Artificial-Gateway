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
    <svg width="28" height="28" viewBox="0 0 1024 1024" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <path fill="#0079F2" fill-opacity="0.1" stroke="#0079F2" stroke-width="16" stroke-linejoin="round" d="M 651,384 C 647,383 643,383 639,385 C 600,405 564,429 531,457 C 478,502 439,556 412,619 C 408,628 404,638 402,648 C 399,659 390,664 380,662 L 653,662 L 653,355 Z"/>
      <path fill="#0079F2" d="M490.544,421.526 C521.405,396.689 554.015,375.145 588.799,356.944 C595.544,353.414 600.973,349.826 603.953,341.774 C608.829,328.597 624.221,321.690 637.648,324.741 C651.780,327.952 661.416,340.238 661.294,354.888 C661.176,369.129 650.897,382.183 637.241,384.917 C631.835,386.000 626.234,385.925 620.935,384.092 C616.667,382.616 612.916,383.219 608.955,385.203 C569.876,404.771 533.943,429.108 500.722,457.379 C448.479,501.837 408.851,555.741 381.644,618.733 C377.548,628.215 374.114,637.936 371.576,647.973 C368.888,658.603 360.049,664.346 350.358,661.968 C340.923,659.653 335.853,650.100 338.444,639.416 C343.706,617.719 353.143,597.697 363.266,577.969 C386.716,532.264 416.603,491.208 452.866,454.842 C464.629,443.046 477.106,431.996 490.544,421.526 Z"/>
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
                    <div style="font-size:18px;font-weight:800;letter-spacing:-0.03em;color:#0f172a">Artificial Gateway</div>
                    <div style="font-size:12px;color:#64748b;margin-top:2px">Unified LLM API Gateway</div>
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
              <p style="margin:0;color:#64748b;font-size:12px;line-height:1.6">You received this email because you have an Artificial Gateway account.<br><a href="https://artificial-gateway.com/account" style="color:#0079F2;text-decoration:none">Manage email preferences</a> · <a href="https://artificial-gateway.com" style="color:#0079F2;text-decoration:none">artificial-gateway.com</a></p>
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
    ${p("Click the button below to verify your email address. This link expires in 24 hours.")}
    ${btn(link, "Verify email address")}
    ${divider()}
    <p style="color:#64748b;font-size:12px;line-height:1.6;margin:0">If you didn't create an account, you can ignore this email.</p>
  `);
  const text = `Verify your email address\n\nClick the link below to verify your email:\n\n${link}\n\nThis link expires in 24 hours.\n\n— The Artificial Gateway team`;
  return { html, text };
}

export function buildPasswordResetTemplate(link: string): ActionEmailTemplate {
  const html = wrapHtml(`
    ${h1("Reset your password")}
    ${p("We received a request to reset the password for your account. Click the button below — this link expires in 1 hour.")}
    ${btn(link, "Reset my password")}
    ${divider()}
    <p style="color:#64748b;font-size:12px;line-height:1.6;margin:0">If you didn't request a password reset, you can safely ignore this email. Your password won't change.</p>
  `);
  const text = `Reset your password\n\n${link}\n\nThis link expires in 1 hour. If you didn't request this, ignore this email.\n\n— The Artificial Gateway team`;
  return { html, text };
}

export function buildEmailChangeTemplate(link: string): ActionEmailTemplate {
  const html = wrapHtml(`
    ${h1("Confirm your new email address")}
    ${p("Click the button below to confirm this as the new email address for your account. This link expires in 24 hours.")}
    ${btn(link, "Confirm new email")}
    ${divider()}
    <p style="color:#64748b;font-size:12px;line-height:1.6;margin:0">If you didn't request this change, please <a href="https://artificial-gateway.com/account" style="color:#0079F2;text-decoration:none">secure your account</a> immediately.</p>
  `);
  const text = `Confirm your new email address\n\n${link}\n\nExpires in 24 hours.\n\n— The Artificial Gateway team`;
  return { html, text };
}

export function buildTwoFactorTemplate(link: string, code: string): ActionEmailTemplate {
  const html = wrapHtml(`
    ${h1("Your login verification code")}
    ${p("Use the code below to finish signing in. This code expires in 10 minutes.")}
    <div style="display:inline-block;padding:12px 16px;border:1px solid #dbeafe;border-radius:12px;background:#f8fbff;margin-bottom:8px">
      <span style="font-size:28px;letter-spacing:0.22em;font-weight:800;color:#0079F2">${code}</span>
    </div>
    ${p("Or verify instantly with the secure button below.")}
    ${btn(link, "Verify sign in")}
    ${divider()}
    <p style="color:#64748b;font-size:12px;line-height:1.6;margin:0">If this wasn't you, change your password immediately and review account activity.</p>
  `);
  const text = `Login verification\n\nCode: ${code}\n\nOr verify instantly: ${link}\n\nThis code expires in 10 minutes.\n\n— The Artificial Gateway team`;
  return { html, text };
}
