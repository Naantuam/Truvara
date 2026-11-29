import nodemailer from "nodemailer";

// Sends email through the Gmail API (HTTPS, port 443) instead of Gmail SMTP
// (port 587). Same Gmail account, same sender, same emails -- but Render's
// free tier blocks outbound SMTP ports and allows HTTPS, so this route works
// there. No extra dependency: Node's built-in fetch talks to Google, and
// Nodemailer only builds the message (it does not connect anywhere here).
//
// Needs, from a one-time setup (see scripts/gmailAuth.js):
//   GMAIL_CLIENT_ID, GMAIL_CLIENT_SECRET, GMAIL_REFRESH_TOKEN
// The refresh token belongs to the sending account (truvarasystem@gmail.com)
// and only allows sending mail (scope gmail.send) -- it cannot read the inbox.

const TOKEN_URL = "https://oauth2.googleapis.com/token";
const SEND_URL = "https://gmail.googleapis.com/gmail/v1/users/me/messages/send";
export const GMAIL_SEND_SCOPE = "https://www.googleapis.com/auth/gmail.send";

export function gmailApiConfigured() {
  return Boolean(
    process.env.GMAIL_CLIENT_ID && process.env.GMAIL_CLIENT_SECRET && process.env.GMAIL_REFRESH_TOKEN
  );
}

// Error carrying Google's reason (e.g. invalid_grant = token revoked or
// expired) without any credential in it.
export class GmailApiError extends Error {
  constructor(message, { code, status } = {}) {
    super(message);
    this.name = "GmailApiError";
    this.code = code;
    this.status = status;
  }
}

async function postWithTimeout(url, options, ms = 15000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), ms);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } catch (err) {
    throw new GmailApiError(err.name === "AbortError" ? "Google did not respond in time." : err.message, {
      code: err.name === "AbortError" ? "ETIMEDOUT" : err.code,
    });
  } finally {
    clearTimeout(timer);
  }
}

// Access tokens last about an hour; one is reused until shortly before it
// expires, so most emails cost a single request to Google.
let cached = { token: null, expiresAt: 0 };

export async function getAccessToken({ force = false } = {}) {
  if (!force && cached.token && Date.now() < cached.expiresAt - 60_000) return cached.token;

  const res = await postWithTimeout(TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: process.env.GMAIL_CLIENT_ID,
      client_secret: process.env.GMAIL_CLIENT_SECRET,
      refresh_token: process.env.GMAIL_REFRESH_TOKEN,
      grant_type: "refresh_token",
    }),
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok || !body.access_token) {
    throw new GmailApiError(`Google refused the sign-in token: ${body.error || res.status} ${body.error_description || ""}`.trim(), {
      code: body.error || "TOKEN_REFUSED",
      status: res.status,
    });
  }
  cached = { token: body.access_token, expiresAt: Date.now() + (body.expires_in || 3600) * 1000 };
  return cached.token;
}

// Builds a standard email (headers, plain text + HTML parts, encoded
// subject) the way an SMTP send would, then hands it to Gmail as-is.
const composer = nodemailer.createTransport({ streamTransport: true, buffer: true, newline: "unix" });

async function buildRawMessage(message) {
  const { message: raw } = await composer.sendMail(message);
  return raw.toString("base64url");
}

export async function sendViaGmailApi(message) {
  const raw = await buildRawMessage(message);

  const send = async (token) =>
    postWithTimeout(SEND_URL, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify({ raw }),
    });

  let res = await send(await getAccessToken());
  // A cached token Google has already retired: get a fresh one, try once more.
  if (res.status === 401) res = await send(await getAccessToken({ force: true }));

  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    const reason = body.error?.message || res.statusText;
    throw new GmailApiError(`Gmail API refused the email: ${res.status} ${reason}`, {
      code: body.error?.status || "SEND_REFUSED",
      status: res.status,
    });
  }
}
