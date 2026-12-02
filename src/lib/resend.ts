import { Resend } from "resend";

// Lazily initialized — not created at module load so the build doesn't
// throw when RESEND_API_KEY isn't present in Vercel's build environment.
export function getResend() {
  const key = process.env.RESEND_API_KEY;
  if (!key) throw new Error("RESEND_API_KEY is not set.");
  return new Resend(key);
}

/** Where requests are delivered: Grace's own inbox. Never shown to clients. */
export const CONTACT_EMAIL =
  process.env.CONTACT_EMAIL ?? "inquiries@gracemaealterations.com";

/**
 * The address clients see and reply to: the one on the website. It forwards
 * to Grace, so her personal inbox is never handed out. Site Settings' Email
 * wins when it's filled in.
 */
export const PUBLIC_EMAIL = "inquiries@gracemaealterations.com";

export const FROM_EMAIL =
  process.env.FROM_EMAIL ?? "hello@gracemaealterations.com";
