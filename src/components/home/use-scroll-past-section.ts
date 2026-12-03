"use client";

import { useEffect, type RefObject } from "react";

/** A wheel tick or swipe smaller than this is noise, not a scroll. */
const WHEEL_THRESHOLD = 4;
const SWIPE_THRESHOLD = 8;
/** How long a glide may take before input is let through again (if `scrollend` never fires). */
const GLIDE_TIMEOUT_MS = 1000;
/** After a glide, trackpad and touch momentum keeps arriving for a moment; it is swallowed. */
const SETTLE_MS = 350;
/** A pause this long ends a free scroll (momentum, scrollbar drag) that stopped inside the section. */
const IDLE_MS = 140;

const DOWN_KEYS = new Set(["ArrowDown", "PageDown", " "]);
const UP_KEYS = new Set(["ArrowUp", "PageUp"]);

/**
 * For a full-screen section that opens the page: never let the page rest
 * part-way through it. A light scroll down (wheel, trackpad, swipe, arrow /
 * Page Down / Space) glides to the section below; scrolling up anywhere inside
 * it glides back to the top. Below the section the page scrolls as usual.
 *
 * Visitors who ask for reduced motion jump instead of gliding.
 */
export function useScrollPastSection(ref: RefObject<HTMLElement | null>, enabled: boolean) {
  useEffect(() => {
    const section = ref.current;
    if (!enabled || !section) return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    /** Where the next section starts, in page coordinates. */
    const end = () => section.getBoundingClientRect().bottom + window.scrollY;
    /** The viewport's top edge is inside the section, short of its end. */
    const inside = () => window.scrollY < end() - 1;

    let gliding = false;
    let release = 0;
    let idle = 0;
    let lastY = window.scrollY;
    let lastDirection: 1 | -1 = 1;
    let touchY: number | null = null;

    const glide = (direction: 1 | -1) => {
      const top = direction > 0 ? Math.round(end()) : 0;
      if (Math.abs(window.scrollY - top) < 1) return;
      gliding = true;
      window.clearTimeout(release);
      const settle = () => {
        window.clearTimeout(release);
        release = window.setTimeout(() => (gliding = false), SETTLE_MS);
      };
      window.addEventListener("scrollend", settle, { once: true });
      release = window.setTimeout(() => {
        window.removeEventListener("scrollend", settle);
        gliding = false;
      }, GLIDE_TIMEOUT_MS);
      window.scrollTo({ top, behavior: reducedMotion ? "auto" : "smooth" });
    };

    const onWheel = (event: WheelEvent) => {
      if (event.ctrlKey) return; /* pinch-zoom on a trackpad */
      if (gliding) return event.preventDefault();
      if (!inside() || Math.abs(event.deltaY) < WHEEL_THRESHOLD) return;
      event.preventDefault();
      glide(event.deltaY > 0 ? 1 : -1);
    };

    const onTouchStart = (event: TouchEvent) => {
      touchY = event.touches.length === 1 ? event.touches[0].clientY : null;
    };
    const onTouchMove = (event: TouchEvent) => {
      if (gliding) return event.preventDefault();
      if (touchY === null || !inside()) return;
      const delta = touchY - event.touches[0].clientY;
      if (Math.abs(delta) < SWIPE_THRESHOLD) return;
      event.preventDefault();
      touchY = null;
      glide(delta > 0 ? 1 : -1);
    };

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;
      const target = event.target as HTMLElement | null;
      if (target?.closest("input, textarea, select, [contenteditable], button, a, [role=dialog]")) return;
      const direction = DOWN_KEYS.has(event.key) && !event.shiftKey ? 1 : UP_KEYS.has(event.key) ? -1 : 0;
      if (!direction || !inside()) return;
      event.preventDefault();
      if (!gliding) glide(direction);
    };

    /* A free scroll (scrollbar drag, momentum from below, a link) that comes to rest inside is finished off. */
    const onScroll = () => {
      const y = window.scrollY;
      if (y !== lastY) lastDirection = y > lastY ? 1 : -1;
      lastY = y;
      window.clearTimeout(idle);
      idle = window.setTimeout(() => {
        if (!gliding && window.scrollY > 0 && inside()) glide(lastDirection);
      }, IDLE_MS);
    };

    window.addEventListener("wheel", onWheel, { passive: false });
    window.addEventListener("touchstart", onTouchStart, { passive: true });
    window.addEventListener("touchmove", onTouchMove, { passive: false });
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("touchstart", onTouchStart);
      window.removeEventListener("touchmove", onTouchMove);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("scroll", onScroll);
      window.clearTimeout(release);
      window.clearTimeout(idle);
    };
  }, [ref, enabled]);
}
