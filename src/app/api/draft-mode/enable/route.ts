import { defineEnableDraftMode } from "next-sanity/draft-mode";
import { getPreviewClient } from "@/lib/sanity.client";

/**
 * The Studio's "Edit on the page" calls this to turn on draft mode for the
 * person editing. next-sanity checks the one-time secret the Studio sends
 * against Sanity before anything changes, so nobody else can turn it on.
 */
const client = getPreviewClient();

export const { GET } = client
  ? defineEnableDraftMode({ client })
  : {
      GET: () =>
        new Response(
          "Edit on the page needs SANITY_API_READ_TOKEN (a Sanity Viewer token) set in Vercel. See content/FOR-GRACE.md.",
          { status: 501, headers: { "content-type": "text/plain; charset=utf-8" } }
        ),
    };
