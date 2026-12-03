"use client";

import dynamic from "next/dynamic";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";

import { DEFAULT_LOGO_URL } from "@/lib/content/site-content-types";
import { canOptimizeImage, isPublishableSrc } from "@/lib/media-src";

import { SearchIcon } from "./search-icon";
/* Search opens on demand; its code loads on first use (or hover / focus of the button). */
const loadSearch = () => import("./site-search");
const SiteSearch = dynamic(() => loadSearch().then((module) => module.SiteSearch), { ssr: false });

/**
 * Layout box for the wordmark at its largest rendered size, matching the
 * source file's 2233x384 ratio. Declaring the display size rather than the
 * intrinsic size keeps the generated srcset small (128w/256w instead of 3840w).
 */
const WORDMARK_WIDTH = 116;
const WORDMARK_HEIGHT = 20;

/**
 * A few pixels of slack so a rubber-band overscroll or a one-pixel layout shift
 * does not flicker the backdrop on and off at rest.
 */
const SCROLL_THRESHOLD = 8;

/** The masthead's height; imagery must cover it to float the bar. */
const HEADER_HEIGHT = 60;

/**
 * Imagery marked `data-under-header` (a hero banner set to run under the
 * masthead, a full-screen film) that currently fills the bar's strip at the
 * top of the viewport, wherever it sits on the page.
 */
function imageryUnderBar() {
  for (const element of document.querySelectorAll<HTMLElement>("[data-under-header]")) {
    const { top, bottom } = element.getBoundingClientRect();
    if (top <= 1 && bottom >= HEADER_HEIGHT) return true;
  }
  return false;
}

/**
 * Every animated property runs on one curve so the backdrop, the scrim, and the
 * text all land together. The easing is the same decelerating curve the rail
 * cards use on hover, which is what makes the two read as one interface.
 */
const EASING = "duration-[450ms] ease-[cubic-bezier(0.22,1,0.36,1)]";

/** Fixed masthead carrying the centred Riflesso wordmark. */
type SiteHeaderProps = {
  /** Underlines the matching nav item. The home page marks nothing active. */
  currentSection?: "artists";
  /**
   * Set on pages whose first screen is a photograph. The masthead then rides
   * over that picture in white until the page scrolls under it. Pages that open
   * on paper leave this off — white on white reads as nothing at all.
   */
  overImagery?: boolean;
  /** Wordmark from Site settings; anything unusable falls back to the built-in file. */
  logoUrl: string;
  logoAlt: string;
  /** False when the Artists page is hidden from Site settings. */
  showArtists?: boolean;
};

export function SiteHeader({
  currentSection,
  overImagery = false,
  logoUrl,
  logoAlt,
  showArtists = true,
}: SiteHeaderProps) {
  const artistsActive = currentSection === "artists";
  const logo = isPublishableSrc(logoUrl) ? logoUrl : DEFAULT_LOGO_URL;
  const [scrolled, setScrolled] = useState(false);
  /* Server render and first paint: trust the page; then measure what is under the bar. */
  const [underImagery, setUnderImagery] = useState(overImagery);
  const [searching, setSearching] = useState(false);

  /* ⌘K / Ctrl+K anywhere, or "/" when not typing, opens Search. */
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const typing = (event.target as HTMLElement | null)?.closest("input, textarea, [contenteditable]");
      if (((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") || (event.key === "/" && !typing)) {
        event.preventDefault();
        setSearching(true);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  /* The masthead floats over imagery under it (the hero or a full-screen film,
     at the top or further down) and earns its paper backdrop once anything
     else slides underneath it. */
  useEffect(() => {
    let frame = 0;

    const measure = () => {
      frame = 0;
      const past = window.scrollY > SCROLL_THRESHOLD;
      setScrolled(past);
      setUnderImagery((overImagery && !past) || imageryUnderBar());
    };

    /* Scroll fires many times between two paints. Coalescing to a single frame
       keeps the wheel path cheap and means the class swap lands on a repaint
       boundary rather than mid-frame, which is what removes the visible step. */
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(measure);
    };

    // Browsers restore the previous scroll position before this runs.
    measure();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
  }, [overImagery]);

  /** Over a photograph: transparent bar, white type. */
  const floating = underImagery;
  /** Paper slid under the bar: it takes its backdrop. */
  const onPaper = scrolled && !floating;

  return (
    <header
      className={`fixed top-0 left-0 z-30 h-[60px] w-full transition-[background-color,box-shadow] ${EASING} ${
        onPaper
          ? "bg-paper shadow-[0_1px_0_rgba(0,0,0,0.07)]"
          : "bg-transparent shadow-none"
      }`}
    >
      {/*
       * Safari 26 ignores theme-color and tints its status bar from a fixed,
       * full-width element at the top edge with a solid background (else the
       * body's paper). While the bar floats over imagery this hairline gives it
       * black, so the status bar reads with the photograph instead of white;
       * on paper the bar's own paper backdrop takes over.
       */}
      {floating && <div aria-hidden="true" className="pointer-events-none fixed inset-x-0 top-0 h-px bg-black" />}

      {/*
       * Hero frames run from near-black to blown-out white, so white type needs
       * a floor under it. This scrim is light enough to leave the photograph
       * intact and fades out with everything else once the bar turns to paper.
       */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-x-0 top-0 h-[140%] bg-gradient-to-b from-black/35 to-transparent transition-opacity ${EASING} ${
          floating ? "opacity-100" : "opacity-0"
        }`}
      />

      <div
        className={`relative flex h-full items-center justify-between pr-[max(1.25rem,env(safe-area-inset-right))] pl-[max(1.25rem,env(safe-area-inset-left))] transition-colors ${EASING} ${
          floating
            ? "text-paper [text-shadow:0_1px_4px_rgba(0,0,0,0.5)]"
            : "text-ink [text-shadow:none]"
        }`}
      >
        {/* A hidden Artists page keeps its slot so the wordmark stays centred. */}
        {showArtists ? (
          <Link
            href="/artists"
            aria-current={artistsActive ? "page" : undefined}
            className={`font-sans text-[13px] leading-[94%] font-bold tracking-[-0.5px] sm:text-[15px] ${
              artistsActive
                ? "underline decoration-2 underline-offset-[3px]"
                : "no-underline"
            }`}
          >
            Artists
          </Link>
        ) : (
          <span aria-hidden="true" />
        )}

        <Link
          href="/"
          aria-label={`${logoAlt || "Riflesso"} homepage`}
          className="absolute top-1/2 left-1/2 flex -translate-x-1/2 -translate-y-1/2 items-center"
        >
          {/*
           * The wordmark asset is fixed, so the floating state recolours it in
           * CSS rather than swapping in a second file. Both states name the
           * same three filter functions — a filter list only interpolates
           * against another list of the same shape, and `none` is not one, so
           * spelling out the identity values is what buys the fade.
           */}
          <Image
            src={logo}
            alt=""
            width={WORDMARK_WIDTH}
            height={WORDMARK_HEIGHT}
            priority
            unoptimized={!canOptimizeImage(logo)}
            className={`h-[16px] w-auto sm:h-[20px] transition-[filter] ${EASING} ${
              floating
                ? "brightness-0 invert drop-shadow-[0_1px_4px_rgba(0,0,0,0.5)]"
                : "brightness-100 invert-0 drop-shadow-none"
            }`}
          />
        </Link>

        <button
          type="button"
          aria-haspopup="dialog"
          aria-expanded={searching}
          onClick={() => setSearching(true)}
          onPointerEnter={() => void loadSearch()}
          onFocus={() => void loadSearch()}
          className="flex cursor-pointer items-center gap-[7px] font-sans text-[13px] leading-[94%] font-bold tracking-[-0.5px] sm:text-[15px]"
        >
          <span>Search</span>
          <SearchIcon size={17} />
        </button>
      </div>

      {searching && <SiteSearch onClose={() => setSearching(false)} />}
    </header>
  );
}
