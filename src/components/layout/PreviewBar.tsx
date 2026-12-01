"use client";

import { useEffect, useState } from "react";

/**
 * Draft mode outside the Studio (someone opened the preview in its own tab):
 * a small note saying so, with the way back to the published site. Inside the
 * Studio's "Edit on the page" frame it stays out of the way.
 */
export default function PreviewBar() {
  const [standalone, setStandalone] = useState(false);
  useEffect(() => setStandalone(window.self === window.top), []);
  if (!standalone) return null;
  return (
    <div className="fixed bottom-4 left-4 z-[60] flex items-center gap-3 bg-near_black text-ivory px-4 py-2.5 shadow-lg font-jost text-sm">
      <span>Showing drafts</span>
      <a href="/api/draft-mode/disable" className="underline underline-offset-4 hover:text-gold_light">
        Leave preview
      </a>
    </div>
  );
}
