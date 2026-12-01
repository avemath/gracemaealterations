"use client";

import { useState, useEffect } from "react";
import { usePathname } from "next/navigation";
import Link from "next/link";
import { m as motion, AnimatePresence } from "framer-motion";
import { pageCtas, type CtaText } from "@/lib/cta";

const EXCLUDED = ["/contact", "/studio"];

interface Props {
  /** Limited availability: some services are waitlisted, the rest book normally. */
  limitedMode?: boolean;
  reopensLabel?: string;
  /** Bridal party is on the waitlist too (Site Settings). */
  partyWaitlisted?: boolean;
  /** The Studio's button words. */
  text?: CtaText;
}

export default function StickyDesktopCTA({ limitedMode = false, reopensLabel = "", partyWaitlisted = false, text }: Props) {
  const [visible, setVisible] = useState(false);
  const pathname = usePathname();
  // One button, matched to the page: two stacked ones sat on top of the text.
  const { main } = pageCtas(pathname, { limitedMode, reopensLabel, partyWaitlisted }, text);
  const excluded = EXCLUDED.includes(pathname) || pathname.startsWith("/studio") || pathname.startsWith("/care");

  useEffect(() => {
    if (excluded) { setVisible(false); return; }

    const onScroll = () => {
      const scrollY = window.scrollY;
      const docH = document.documentElement.scrollHeight;
      const winH = window.innerHeight;
      const nearBottom = scrollY + winH > docH - 220;
      setVisible(scrollY > winH * 0.6 && !nearBottom);
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener("scroll", onScroll);
  }, [excluded]);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ opacity: 0, x: 48 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: 48 }}
          transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
          className="fixed right-6 bottom-8 z-40 hidden lg:flex flex-col items-end gap-2"
        >
          <Link
            href={main.href}
            className="btn-gold shadow-[0_4px_24px_rgba(201,168,76,0.32)] whitespace-nowrap"
          >
            {main.label}
          </Link>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
