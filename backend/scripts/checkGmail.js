import "dotenv/config";
import { gmailApiConfigured, getAccessToken, sendViaGmailApi } from "../src/utils/gmailApi.js";

// Diagnostic for the Gmail API sender. Prints no credentials.
//   npm run check:gmail                     -- checks the sign-in token only
//   npm run check:gmail -- you@example.com  -- also sends one test email
// Works the same in Render's Shell tab, to prove sending works from there.
async function main() {
  if (!gmailApiConfigured()) {
    console.log("GMAIL_CLIENT_ID, GMAIL_CLIENT_SECRET and GMAIL_REFRESH_TOKEN are not all set -- the Gmail API sender is off.");
    process.exitCode = 1;
    return;
  }
  await getAccessToken({ force: true });
  console.log("OK: Google accepted the sign-in token.");

  const to = process.argv[2];
  if (!to) {
    console.log("Add an email address to also send a test message: npm run check:gmail -- you@example.com");
    return;
  }
  await sendViaGmailApi({
    from: process.env.MAIL_FROM || process.env.SMTP_USER,
    to,
    subject: "Truvara test email",
    text: "This is a test from Truvara's Gmail API sender. If you can read this, email delivery works.",
  });
  console.log(`OK: test email sent to ${to}. Check that inbox (and spam).`);
}

main().catch((err) => {
  console.error(`FAILED: ${err.code || ""} ${err.message}`);
  process.exitCode = 1;
});
