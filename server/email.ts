import nodemailer from "nodemailer";
import {
  sendVerificationEmailBrevo,
  sendPasswordResetEmailBrevo,
  sendEmailChangeVerificationBrevo,
  sendTwoFactorEmailBrevo,
} from "./brevo";
import { buildEmailChangeTemplate, buildPasswordResetTemplate, buildTwoFactorTemplate, buildVerificationTemplate } from "./emailTemplates";

function getTransporter() {
  const host = process.env.SMTP_HOST;
  const port = parseInt(process.env.SMTP_PORT ?? "587", 10);
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;

  if (host && user && pass) {
    return nodemailer.createTransport({
      host,
      port,
      secure: port === 465,
      auth: { user, pass },
    });
  }
  return null;
}

const FROM = process.env.SMTP_FROM ?? "Statfolio <noreply@getstatfolio.com>";

export async function sendVerificationEmail(
  to: string,
  token: string,
  baseUrl: string,
): Promise<void> {
  const link = `${baseUrl}/api/me/verify-email?token=${token}`;
  const { html, text } = buildVerificationTemplate(link);

  if (process.env.BREVO_API_KEY) {
    try {
      await sendVerificationEmailBrevo(to, token, baseUrl);
      return;
    } catch (error) {
      console.error("[email] Brevo verification send failed, attempting SMTP fallback:", error);
    }
  }

  const transporter = getTransporter();
  if (!transporter) {
    console.log(`[email] No SMTP configured. Verification link for ${to}:\n${link}`);
    return;
  }

  await transporter.sendMail({
    from: FROM,
    to,
    subject: "Verify your Statfolio email address",
    text,
    html,
  });
}

export async function sendPasswordResetEmail(
  to: string,
  token: string,
  baseUrl: string,
): Promise<void> {
  const link = `${baseUrl}/auth/reset-password?token=${token}`;
  const { html, text } = buildPasswordResetTemplate(link);

  if (process.env.BREVO_API_KEY) {
    try {
      await sendPasswordResetEmailBrevo(to, token, baseUrl);
      return;
    } catch (error) {
      console.error("[email] Brevo password reset send failed, attempting SMTP fallback:", error);
    }
  }

  const transporter = getTransporter();

  if (!transporter) {
    console.log(`[email] No SMTP configured. Password reset link for ${to}:\n${link}`);
    return;
  }

  await transporter.sendMail({
    from: FROM,
    to,
    subject: "Reset your Statfolio password",
    text,
    html,
  });
}

export async function sendEmailChangeVerification(
  to: string,
  token: string,
  baseUrl: string,
): Promise<void> {
  const link = `${baseUrl}/api/me/verify-email-change?token=${token}`;
  const { html, text } = buildEmailChangeTemplate(link);

  if (process.env.BREVO_API_KEY) {
    try {
      await sendEmailChangeVerificationBrevo(to, token, baseUrl);
      return;
    } catch (error) {
      console.error("[email] Brevo email change verification send failed, attempting SMTP fallback:", error);
    }
  }

  const transporter = getTransporter();

  if (!transporter) {
    console.log(`[email] No SMTP configured. Email change verification link for ${to}:\n${link}`);
    return;
  }

  await transporter.sendMail({
    from: FROM,
    to,
    subject: "Confirm your new Statfolio email address",
    text,
    html,
  });
}


export async function sendTwoFactorEmail(
  to: string,
  code: string,
  challengeId: string,
  token: string,
  baseUrl: string,
): Promise<void> {
  const link = `${baseUrl}/api/login/verify-link?challengeId=${encodeURIComponent(challengeId)}&token=${encodeURIComponent(token)}`;
  const { html, text } = buildTwoFactorTemplate(link, code);

  if (process.env.BREVO_API_KEY) {
    try {
      await sendTwoFactorEmailBrevo(to, code, challengeId, token, baseUrl);
      return;
    } catch (error) {
      console.error("[email] Brevo 2FA send failed, attempting SMTP fallback:", error);
    }
  }

  const transporter = getTransporter();
  if (!transporter) {
    console.log(`[email] No SMTP configured. 2FA verification link for ${to}:\n${link}\nCode: ${code}`);
    return;
  }

  await transporter.sendMail({
    from: FROM,
    to,
    subject: "Your Statfolio verification code",
    text,
    html,
  });
}
