import nodemailer from "nodemailer";
import { gmailApiConfigured, sendViaGmailApi } from "./gmailApi.js";

// Three ways to deliver, picked from the env vars present, in this order:
//   1. Gmail API (GMAIL_CLIENT_ID/SECRET/REFRESH_TOKEN) -- HTTPS, so it works
//      on hosts that block SMTP ports, such as Render's free tier.
//   2. SMTP (SMTP_HOST/PORT/USER/PASS) -- e.g. Gmail SMTP with an app
//      password; fine locally, blocked on Render's free tier.
//   3. Neither: the email is logged to the console so activation links are
//      still usable for testing.
const useGmailApi = gmailApiConfigured();
const smtpConfigured = !useGmailApi && Boolean(process.env.SMTP_HOST);

const transporter = smtpConfigured
  ? nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT || 587),
      secure: process.env.SMTP_SECURE === "true",
      auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
      // Fail within seconds rather than leaving the person waiting on a
      // provider that is down.
      connectionTimeout: 10000,
      greetingTimeout: 10000,
      socketTimeout: 20000,
    })
  : null;

// Raised when the email provider refuses or cannot be reached. The error
// handler turns it into a clear "couldn't send the email" reply instead of a
// generic server error; the provider's reason is logged, never sent back.
export class MailDeliveryError extends Error {
  constructor(cause) {
    super("Email could not be sent.");
    this.name = "MailDeliveryError";
    this.cause = cause;
  }
}

export const mailMethod = useGmailApi ? "gmail-api" : smtpConfigured ? "smtp" : "console";

export async function sendMail({ to, subject, text, html }) {
  if (useGmailApi) {
    try {
      await sendViaGmailApi({
        from: process.env.MAIL_FROM || process.env.SMTP_USER,
        to,
        subject,
        text,
        html,
      });
      return;
    } catch (err) {
      // Google's reason (e.g. invalid_grant = token revoked/expired) is
      // logged; no credentials are in the message.
      console.error(`[mailer] Sending "${subject}" via Gmail API failed: ${err.code || ""} ${err.message}`);
      throw new MailDeliveryError(err);
    }
  }

  if (!transporter) {
    console.log(`\n[mailer] SMTP not configured -- logging email instead of sending it.`);
    console.log(`[mailer] To: ${to}`);
    console.log(`[mailer] Subject: ${subject}`);
    console.log(`[mailer] Body:\n${text}\n`);
    return;
  }

  try {
    await transporter.sendMail({
      from: process.env.MAIL_FROM || process.env.SMTP_USER,
      to,
      subject,
      text,
      html,
    });
  } catch (err) {
    // code / responseCode / response say why (e.g. EAUTH 535 = login
    // rejected, 550 daily limit, ETIMEDOUT = unreachable). No credentials.
    console.error(
      `[mailer] Sending "${subject}" failed: ${err.code || ""} ${err.responseCode || ""} ${err.response || err.message}`
    );
    throw new MailDeliveryError(err);
  }
}
