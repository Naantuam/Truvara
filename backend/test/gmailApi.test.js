import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";

const ENV = { GMAIL_CLIENT_ID: "id", GMAIL_CLIENT_SECRET: "secret", GMAIL_REFRESH_TOKEN: "refresh" };

describe("Gmail API sender", () => {
  beforeEach(() => {
    vi.resetModules();
    Object.assign(process.env, ENV);
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    for (const k of Object.keys(ENV)) delete process.env[k];
  });

  it("exchanges the refresh token, then sends the message as base64url MIME", async () => {
    const calls = [];
    vi.stubGlobal("fetch", vi.fn(async (url, opts) => {
      calls.push({ url, opts });
      if (url.includes("oauth2")) return new Response(JSON.stringify({ access_token: "tok", expires_in: 3600 }), { status: 200 });
      return new Response("{}", { status: 200 });
    }));
    const { sendViaGmailApi } = await import("../src/utils/gmailApi.js");
    await sendViaGmailApi({ from: "Truvara <a@gmail.com>", to: "b@example.com", subject: "Hi", text: "Body" });

    expect(calls[0].url).toContain("oauth2.googleapis.com/token");
    expect(calls[0].opts.body.get("grant_type")).toBe("refresh_token");
    expect(calls[1].opts.headers.Authorization).toBe("Bearer tok");
    const raw = Buffer.from(JSON.parse(calls[1].opts.body).raw, "base64url").toString();
    expect(raw).toMatch(/^To: b@example.com$/m);
    expect(raw).toMatch(/^Subject: Hi$/m);
    expect(raw).toContain("Body");
  });

  it("reuses the access token for later emails", async () => {
    const fetchMock = vi.fn(async (url) =>
      url.includes("oauth2")
        ? new Response(JSON.stringify({ access_token: "tok", expires_in: 3600 }), { status: 200 })
        : new Response("{}", { status: 200 })
    );
    vi.stubGlobal("fetch", fetchMock);
    const { sendViaGmailApi } = await import("../src/utils/gmailApi.js");
    await sendViaGmailApi({ from: "a@gmail.com", to: "b@example.com", subject: "1", text: "x" });
    await sendViaGmailApi({ from: "a@gmail.com", to: "b@example.com", subject: "2", text: "x" });
    expect(fetchMock.mock.calls.filter(([u]) => u.includes("oauth2"))).toHaveLength(1);
  });

  it("reports Google's reason when the refresh token is refused", async () => {
    vi.stubGlobal("fetch", vi.fn(async () =>
      new Response(JSON.stringify({ error: "invalid_grant", error_description: "Token has been expired or revoked." }), { status: 400 })
    ));
    const { sendViaGmailApi } = await import("../src/utils/gmailApi.js");
    await expect(sendViaGmailApi({ from: "a@gmail.com", to: "b@example.com", subject: "x", text: "x" }))
      .rejects.toMatchObject({ code: "invalid_grant" });
  });

  it("mailer turns a Gmail API failure into MailDeliveryError", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({ error: "invalid_grant" }), { status: 400 })));
    const { sendMail, MailDeliveryError, mailMethod } = await import("../src/utils/mailer.js");
    expect(mailMethod).toBe("gmail-api");
    await expect(sendMail({ to: "b@example.com", subject: "x", text: "x" })).rejects.toBeInstanceOf(MailDeliveryError);
  });
});
