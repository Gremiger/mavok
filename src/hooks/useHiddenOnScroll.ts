"use client";

import { useEffect, useState } from "react";

/** True while the page scrolls down: floating buttons step aside so they don't cover what's being read. */
export function useHiddenOnScroll(): boolean {
  const [hidden, setHidden] = useState(false);
  useEffect(() => {
    let last = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      if (y > 8 && y >= max) {
        // iOS bounces back from the bottom: that isn't the user scrolling up.
        last = max;
        setHidden(true);
      } else if (y <= 8 || Math.abs(y - last) > 8) {
        setHidden(y > 8 && y > last);
        last = y;
      }
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  return hidden;
}

/** Classes for the hidden state; keyboard focus brings the button back. */
export const HIDDEN_FAB =
  "translate-y-6 opacity-0 pointer-events-none focus-within:translate-y-0 focus-within:opacity-100 focus-within:pointer-events-auto";
