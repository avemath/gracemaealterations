import type { Page } from "@playwright/test";
import { createHmac } from "crypto";

/**
 * Keyboard and form interaction only exists after React attaches its
 * handlers, so tests wait for hydration rather than racing it.
 */
export async function hydrated(page: Page, selector: string) {
  await page.waitForFunction((sel) => {
    const el = document.querySelector(sel);
    return !!el && Object.keys(el).some((k) => k.startsWith("__reactProps"));
  }, selector);
}

/**
 * Signs a webhook body the way Sanity does: HMAC-SHA256 over "<timestamp>.<body>",
 * base64url, sent as "t=…,v1=…" in the sanity-webhook-signature header.
 */
export function signWebhook(body: string, key: string, t = Date.now()) {
  const v1 = createHmac("sha256", key).update(`${t}.${body}`).digest("base64url");
  return `t=${t},v1=${v1}`;
}
