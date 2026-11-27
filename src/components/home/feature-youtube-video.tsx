"use client";

/* eslint-disable @next/next/no-img-element */

import { useState } from "react";

import { youtubeEmbedUrl, youtubeThumbnailUrl } from "@/lib/youtube-video";

import { SectionHeading } from "./section-heading";

/**
 * A homepage Video section backed by a YouTube link. Until the visitor presses
 * play it is only the video's thumbnail and a button — no YouTube script, no
 * cookies, nothing heavy on page load. Pressing play swaps in the
 * privacy-enhanced (youtube-nocookie) player, already playing.
 */
export function FeatureYoutubeVideo({
  heading,
  videoId,
  startSeconds,
}: {
  heading: string;
  videoId: string;
  startSeconds: number;
}) {
  const [playing, setPlaying] = useState(false);
  const title = heading.trim() || "Film";

  return (
    <section className="rfl-reveal pt-[70px]">
      {heading.trim() && <SectionHeading>{heading}</SectionHeading>}
      <div className="px-5">
        <div className="relative aspect-video w-full overflow-hidden bg-black">
          {playing ? (
            <iframe
              src={youtubeEmbedUrl(videoId, startSeconds)}
              title={title}
              allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
              allowFullScreen
              referrerPolicy="strict-origin-when-cross-origin"
              className="absolute inset-0 h-full w-full border-0"
            />
          ) : (
            <button
              type="button"
              onClick={() => setPlaying(true)}
              aria-label={`Play ${title}`}
              className="group absolute inset-0 cursor-pointer"
            >
              <img
                src={youtubeThumbnailUrl(videoId)}
                alt=""
                loading="lazy"
                draggable={false}
                className="h-full w-full object-cover transition-opacity group-hover:opacity-90"
              />
              <span
                aria-hidden="true"
                className="absolute top-1/2 left-1/2 flex h-[72px] w-[72px] -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-black/70 text-white transition-transform group-hover:scale-105"
              >
                <svg width="26" height="26" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M8 5.5v13l10.5-6.5z" />
                </svg>
              </span>
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
