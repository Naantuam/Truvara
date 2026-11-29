import { MailDeliveryError } from "../utils/mailer.js";

// Last-resort handler. Never leak stack traces or raw error messages to the
// client -- log server-side, return a generic message.
export function errorHandler(err, req, res, _next) {
  if (err instanceof MailDeliveryError) {
    // The reason was already logged by the mailer.
    return res.status(503).json({
      detail: "We couldn't send the email right now. Please try again in a few minutes.",
      code: "EMAIL_UNAVAILABLE",
    });
  }
  console.error(err);
  res.status(500).json({ detail: "Internal server error." });
}
