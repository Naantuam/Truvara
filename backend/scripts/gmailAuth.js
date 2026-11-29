import "dotenv/config";
import http from "node:http";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { GMAIL_SEND_SCOPE } from "../src/utils/gmailApi.js";

// ONE-TIME SETUP for sending email through the Gmail API.
//   npm run gmail:auth
//
// 1. Reads GMAIL_CLIENT_ID and GMAIL_CLIENT_SECRET from .env (from the
//    Google Cloud "Desktop app" OAuth client).
// 2. Prints a Google sign-in link. Open it in a browser signed in as the
//    SENDING account (truvarasystem@gmail.com) and allow "Send email on your
//    behalf" -- that is the only permission asked for; it cannot read mail.
// 3. Google sends the browser back to this script on 127.0.0.1, which swaps
//    the one-time code for a long-lived refresh token and writes it into
//    .env as GMAIL_REFRESH_TOKEN. The token is never printed.
// Then copy the three GMAIL_* values from .env to Render.

const ENV_PATH = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../.env");
const PORT = 53682;
const REDIRECT_URI = `http://127.0.0.1:${PORT}`;

function saveToEnv(name, value) {
  const line = `${name}="${value}"`;
  const current = fs.existsSync(ENV_PATH) ? fs.readFileSync(ENV_PATH, "utf8") : "";
  const pattern = new RegExp(`^${name}=.*$`, "m");
  const next = pattern.test(current)
    ? current.replace(pattern, line)
    : `${current.replace(/\n?$/, "\n")}${line}\n`;
  fs.writeFileSync(ENV_PATH, next);
}

async function main() {
  const clientId = process.env.GMAIL_CLIENT_ID;
  const clientSecret = process.env.GMAIL_CLIENT_SECRET;
  if (!clientId || !clientSecret) {
    throw new Error("Add GMAIL_CLIENT_ID and GMAIL_CLIENT_SECRET to backend/.env first (from the Google Cloud OAuth client).");
  }

  const state = crypto.randomBytes(16).toString("hex");
  const authUrl = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  authUrl.search = new URLSearchParams({
    client_id: clientId,
    redirect_uri: REDIRECT_URI,
    response_type: "code",
    scope: GMAIL_SEND_SCOPE,
    access_type: "offline", // ask for a refresh token
    prompt: "consent", // always return one, even if allowed before
    state,
  }).toString();

  const code = await new Promise((resolve, reject) => {
    const server = http.createServer((req, res) => {
      const url = new URL(req.url, REDIRECT_URI);
      if (url.pathname !== "/") {
        res.writeHead(404).end();
        return;
      }
      const finish = (status, message, outcome) => {
        res.writeHead(status, { "Content-Type": "text/plain; charset=utf-8" }).end(message);
        server.close();
        outcome();
      };
      if (url.searchParams.get("state") !== state) {
        return finish(400, "This link doesn't match the sign-in that was started. Run npm run gmail:auth again.", () =>
          reject(new Error("State mismatch -- sign-in not completed."))
        );
      }
      if (url.searchParams.get("error")) {
        const why = url.searchParams.get("error");
        return finish(400, `Google sign-in was not completed (${why}). You can close this tab.`, () =>
          reject(new Error(`Google sign-in was not completed: ${why}`))
        );
      }
      finish(200, "Done -- Truvara can now send email through Gmail. You can close this tab and return to the terminal.", () =>
        resolve(url.searchParams.get("code"))
      );
    });
    server.on("error", reject);
    server.listen(PORT, "127.0.0.1", () => {
      console.log("\nOpen this link in a browser signed in as the SENDING Gmail account (truvarasystem@gmail.com):\n");
      console.log(authUrl.toString());
      console.log("\nWaiting for Google to send you back here...");
    });
  });

  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      code,
      client_id: clientId,
      client_secret: clientSecret,
      redirect_uri: REDIRECT_URI,
      grant_type: "authorization_code",
    }),
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok || !body.refresh_token) {
    throw new Error(`Google did not return a refresh token: ${body.error || res.status} ${body.error_description || ""}`);
  }

  saveToEnv("GMAIL_REFRESH_TOKEN", body.refresh_token);
  console.log("\nSaved GMAIL_REFRESH_TOKEN to backend/.env (not printed).");
  console.log("Next: npm run check:gmail -- you@example.com   (sends one test email)");
}

main().catch((err) => {
  console.error(`FAILED: ${err.message}`);
  process.exitCode = 1;
});
