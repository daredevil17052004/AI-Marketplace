import nodemailer from "nodemailer";
import logger from "./logger.js";

function getTransporter() {
  const host = process.env.SMTP_HOST;
  const port = Number(process.env.SMTP_PORT || 587);
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;

  if (!host || !user || !pass) {
    return null;
  }

  return nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    auth: { user, pass },
  });
}

/**
 * Dispatches a password reset email via configured SMTP transport.
 * Falls back to structured server console logging in local development when SMTP is unconfigured.
 */
export async function sendPasswordResetEmail(
  toEmail: string,
  resetUrl: string
): Promise<void> {
  const transporter = getTransporter();
  const from = process.env.SMTP_FROM || process.env.SMTP_USER || "noreply@novyra.ai";

  if (!transporter) {
    logger.info(
      { toEmail, resetUrl },
      "[DEV MAIL FALLBACK] SMTP not configured — Password Reset Link generated"
    );
    if (process.env.NODE_ENV !== "test") {
      console.log("\n========================================================");
      console.log(`PASSWORD RESET LINK FOR: ${toEmail}`);
      console.log(`URL: ${resetUrl}`);
      console.log("========================================================\n");
    }
    return;
  }

  const html = `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 520px; margin: 0 auto; padding: 32px; background-color: #FFFDF9; border: 1px solid #EAE3D9; border-radius: 16px;">
      <div style="margin-bottom: 24px;">
        <span style="font-size: 24px; font-weight: 800; color: #FF4F00;">_</span>
        <span style="font-size: 22px; font-weight: 800; color: #201515;">Novy<span style="color: #FF4F00;">ra</span></span>
      </div>
      <h2 style="color: #201515; font-size: 20px; margin-bottom: 12px;">Reset Your Password</h2>
      <p style="color: #5C524C; font-size: 14px; line-height: 1.6; margin-bottom: 24px;">
        We received a request to reset the password for your Novyra account (<strong>${toEmail}</strong>). Click the button below to choose a new password. This link expires in <strong>1 hour</strong>.
      </p>
      <a href="${resetUrl}" style="display: inline-block; background-color: #FF4F00; color: #FFFFFF; font-weight: 700; font-size: 14px; text-decoration: none; padding: 12px 24px; border-radius: 9999px;">
        Reset Password
      </a>
      <p style="color: #887E78; font-size: 12px; line-height: 1.5; margin-top: 28px;">
        If you didn't request this, you can safely ignore this email. Your password will remain unchanged.
      </p>
      <p style="color: #887E78; font-size: 11px; word-break: break-all; margin-top: 12px;">
        Or copy and paste this URL: ${resetUrl}
      </p>
    </div>
  `;

  await transporter.sendMail({
    from,
    to: toEmail,
    subject: "Reset your Novyra password",
    text: `Reset your Novyra password using this link (expires in 1 hour): ${resetUrl}`,
    html,
  });

  logger.info({ toEmail }, "Password reset email sent via SMTP");
}
