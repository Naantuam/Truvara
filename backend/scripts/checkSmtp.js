import "dotenv/config";
import nodemailer from "nodemailer";

// Diagnostic: connects and logs in to the SMTP server in .env, then
// disconnects. Sends nothing. Prints the host and port tried, never the
// username or password.
//   npm run check:smtp
async function main() {
  const host = process.env.SMTP_HOST;
  const port = Number(process.env.SMTP_PORT || 587);
  if (!host) {
    console.log("SMTP_HOST is not set in .env -- emails are only logged to the console.");
    return;
  }
  console.log(`Trying ${host}:${port} (secure=${process.env.SMTP_SECURE === "true"}) ...`);
  const transporter = nodemailer.createTransport({
    host,
    port,
    secure: process.env.SMTP_SECURE === "true",
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
    connectionTimeout: 10000,
    greetingTimeout: 10000,
  });
  await transporter.verify();
  console.log("OK: connected and logged in. The mail server and account are working from this machine.");
}

main().catch((err) => {
  console.error(`FAILED: ${err.code || ""} ${err.responseCode || ""} ${err.response || err.message}`);
  process.exitCode = 1;
});
