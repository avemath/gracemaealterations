"use client";

import dynamic from "next/dynamic";

// The Studio's click-to-edit overlay is about 60 KB (compressed) of Sanity
// code. Imported straight into the root layout, Next shipped it to every
// visitor even though it only renders in draft mode. Loaded this way it is
// its own chunk, fetched only when draft mode renders this component.
const VisualEditing = dynamic(() => import("next-sanity/visual-editing").then((m) => m.VisualEditing), { ssr: false });
const PreviewBar = dynamic(() => import("./PreviewBar"), { ssr: false });

/** Draft mode only (the layout decides): click-to-edit and the preview note. */
export default function DraftTools() {
  return (
    <>
      <VisualEditing />
      <PreviewBar />
    </>
  );
}
