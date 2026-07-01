import { Resend } from "resend";

const resendApiKey = process.env.RESEND_API_KEY;
const resend = resendApiKey ? new Resend(resendApiKey) : null;

const FROM_ADDRESS = "noreply@artificialgateway.com";

export function isEmailConfigured(): boolean {
  return !!resend;
}

export async function sendInvitationEmail(params: {
  email: string;
  inviterName: string;
  workspaceName: string;
  role: string;
  acceptLink: string;
}): Promise<boolean> {
  if (!resend) {
    console.warn("[email] Resend not configured — invitation email not sent, but link available:", params.acceptLink);
    return false;
  }

  const { email, inviterName, workspaceName, role, acceptLink } = params;
  const roleLabel = role === "admin" ? "Admin" : "Member";

  try {
    await resend.emails.send({
      from: FROM_ADDRESS,
      to: email,
      subject: `You've been invited to ${workspaceName} on Artificial Gateway`,
      html: `
        <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 480px; margin: 0 auto;">
          <div style="background: #f5f5f5; border-radius: 8px; padding: 32px;">
            <h2 style="margin: 0 0 8px; font-size: 20px; color: #111;">Invitation to join ${workspaceName}</h2>
            <p style="color: #555; margin: 0 0 24px; font-size: 14px; line-height: 1.5;">
              ${inviterName} has invited you to join the workspace <strong>${workspaceName}</strong> as a <strong>${roleLabel}</strong>.
            </p>
            <a href="${acceptLink}" style="display: inline-block; background: #6366f1; color: #fff; text-decoration: none; padding: 10px 24px; border-radius: 6px; font-size: 14px; font-weight: 500;">
              Accept Invitation
            </a>
            <p style="color: #888; margin-top: 24px; font-size: 12px;">
              This invitation expires in 7 days. If you weren't expecting this, you can safely ignore this email.
            </p>
          </div>
        </div>
      `,
    });
    return true;
  } catch (err) {
    console.error("[email] Failed to send invitation:", err);
    return false;
  }
}

export async function sendKeyRotationEmail(params: {
  email: string;
  keyName: string;
  newKeyRaw: string;
  graceDays: number;
}): Promise<boolean> {
  if (!resend) {
    console.log(`[email] Rotation email not sent (Resend not configured). New key for "${params.keyName}": ${params.newKeyRaw}`);
    return false;
  }
  try {
    await resend.emails.send({
      from: FROM_ADDRESS,
      to: params.email,
      subject: `API key "${params.keyName}" has been rotated`,
      html: `
        <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 480px; margin: 0 auto;">
          <div style="background: #f5f5f5; border-radius: 8px; padding: 32px;">
            <h2 style="margin: 0 0 8px; font-size: 20px; color: #111;">API Key Rotated: ${params.keyName}</h2>
            <p style="color: #555; margin: 0 0 16px; font-size: 14px; line-height: 1.5;">
              Your API key <strong>${params.keyName}</strong> has been automatically rotated.
            </p>
            <p style="color: #333; font-size: 13px; font-weight: 600; margin-bottom: 6px;">New API Key:</p>
            <code style="display: block; background: #eee; padding: 10px 14px; border-radius: 4px; font-size: 12px; word-break: break-all; margin-bottom: 16px;">${params.newKeyRaw}</code>
            <p style="color: #888; font-size: 12px;">
              Your old key will continue to work for <strong>${params.graceDays} days</strong>.
              Update your applications with the new key before then.
            </p>
          </div>
        </div>
      `,
    });
    return true;
  } catch (err) {
    console.error("[email] Failed to send rotation email:", err);
    return false;
  }
}

export async function sendKeyRotationWarningEmail(params: {
  email: string;
  keyName: string;
  daysUntilRotation: number;
}): Promise<boolean> {
  if (!resend) return false;
  try {
    await resend.emails.send({
      from: FROM_ADDRESS,
      to: params.email,
      subject: `API key "${params.keyName}" will rotate in ${params.daysUntilRotation} days`,
      html: `
        <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 480px; margin: 0 auto;">
          <div style="background: #f5f5f5; border-radius: 8px; padding: 32px;">
            <h2 style="margin: 0 0 8px; font-size: 20px; color: #111;">API Key Rotation Notice</h2>
            <p style="color: #555; font-size: 14px; line-height: 1.5;">
              Your API key <strong>${params.keyName}</strong> will be automatically rotated in <strong>${params.daysUntilRotation} days</strong>.
            </p>
            <p style="color: #888; font-size: 12px; margin-top: 16px;">
              A new key will be generated and sent to you. No action is needed.
              The old key will continue to work for 7 days after rotation.
            </p>
          </div>
        </div>
      `,
    });
    return true;
  } catch (err) {
    console.error("[email] Failed to send rotation warning:", err);
    return false;
  }
}
