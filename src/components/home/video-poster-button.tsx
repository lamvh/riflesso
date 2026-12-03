"use client";

/* eslint-disable @next/next/no-img-element */

import { useState } from "react";

import { optimizedImgProps } from "@/lib/optimized-img-props";

/** Page gutter is 20px each side, so the still is drawn at the viewport less 40px. */
const SIZES = "calc(100vw - 40px)";

/**
 * The still and play button a Video section shows before anything of the video
 * loads. An uploaded poster comes through the image optimiser with a full
 * srcSet, so it is sharp at every screen width; `fallbacks` are tried in order
 * when a source fails (used for YouTube's thumbnail sizes).
 *
 * `fill` lays the still over a box the parent sizes (the 16:9 YouTube frame);
 * otherwise the still sets the height from its own ratio. `position` is the
 * editor's focus (CSS object-position) for whatever the frame crops away; it
 * applies to the first source only, the editor's own still. `stillOnly`
 * draws the still without the play button and ignores clicks (an autoplaying
 * section, while its player loads).
 */
export function VideoPosterButton({
  src,
  fallbacks = [],
  position = "",
  stillOnly = false,
  title,
  fill,
  onPlay,
}: {
  src: string;
  fallbacks?: string[];
  position?: string;
  stillOnly?: boolean;
  title: string;
  fill: boolean;
  onPlay: () => void;
}) {
  const sources = [src, ...fallbacks].filter(Boolean);
  const [attempt, setAttempt] = useState(0);
  const current = sources[attempt] ?? "";
  const next = () => setAttempt((value) => (value + 1 < sources.length ? value + 1 : value));

  return (
    <button
      type="button"
      onClick={stillOnly ? undefined : onPlay}
      disabled={stillOnly}
      aria-label={stillOnly ? title : `Play ${title}`}
      className={`group block w-full bg-black ${stillOnly ? "cursor-default" : "cursor-pointer"} ${fill ? "absolute inset-0" : "relative"}`}
    >
      {current && (
        <img
          key={current}
          {...optimizedImgProps(current, SIZES)}
          alt=""
          loading="lazy"
          draggable={false}
          style={attempt === 0 && position.trim() ? { objectPosition: position } : undefined}
          onError={next}
          /* YouTube answers a missing size with a 120px grey placeholder rather than an error. */
          onLoad={(event) => {
            if (event.currentTarget.naturalWidth <= 120) next();
          }}
          className={`block w-full object-cover transition-opacity group-hover:opacity-90 ${
            fill ? "h-full" : "h-auto max-h-[85vh]"
          }`}
        />
      )}
      {!current && !fill && <span className="block aspect-video w-full" />}
      <span
        aria-hidden="true"
        hidden={stillOnly}
        className="absolute top-1/2 left-1/2 flex h-[72px] w-[72px] -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-black/70 text-white transition-transform group-hover:scale-105"
      >
        <svg width="26" height="26" viewBox="0 0 24 24" fill="currentColor">
          <path d="M8 5.5v13l10.5-6.5z" />
        </svg>
      </span>
    </button>
  );
}
