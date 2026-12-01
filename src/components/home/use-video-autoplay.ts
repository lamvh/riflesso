"use client";

import { useEffect, useRef, useState } from "react";

/** How much of the section must be on screen before it plays. */
const VISIBLE_SHARE = 0.5;

/**
 * For a Video section set to autoplay: whether it may play right now. True
 * while at least half of the observed element is on screen, never when the
 * visitor asked for reduced motion (they keep the press-to-play still), and
 * never when `wanted` is false. Before the browser has measured anything it
 * is false, so the server render and first paint show the still.
 */
export function useVideoAutoplay<T extends Element>(wanted: boolean) {
  const ref = useRef<T>(null);
  const [inView, setInView] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    if (!wanted) return;
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReducedMotion(query.matches);
    sync();
    query.addEventListener("change", sync);
    return () => query.removeEventListener("change", sync);
  }, [wanted]);

  useEffect(() => {
    const element = ref.current;
    if (!wanted || !element) return;
    const observer = new IntersectionObserver(([entry]) => setInView(entry.intersectionRatio >= VISIBLE_SHARE), {
      threshold: [0, VISIBLE_SHARE, 1],
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, [wanted]);

  return { ref, autoplay: wanted && !reducedMotion, play: wanted && !reducedMotion && inView };
}
