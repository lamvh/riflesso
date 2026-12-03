"use client";

import { useState } from "react";

import { youtubeEmbedUrl, youtubeThumbnailUrls } from "@/lib/youtube-video";

import { SectionHeading } from "./section-heading";
import { VideoPosterButton } from "./video-poster-button";

/**
 * A homepage Video section backed by a YouTube link. Until the visitor presses
 * play it is only a still and a button — no YouTube script, no cookies,
 * nothing heavy on page load. The still is the editor's uploaded poster when
 * there is one, otherwise YouTube's sharpest thumbnail for the video. Pressing
 * play swaps in the privacy-enhanced (youtube-nocookie) player, already playing.
 *
 * Sections set to autoplay use FeatureAmbientYoutube instead.
 */
export function FeatureYoutubeVideo({
  heading,
  videoId,
  startSeconds,
  poster,
  posterPos,
}: {
  heading: string;
  videoId: string;
  startSeconds: number;
  poster: string;
  /** Focus of the uploaded still in the 16:9 frame; "" is the centre. */
  posterPos: string;
}) {
  const [playing, setPlaying] = useState(false);

  const title = heading.trim() || "Film";
  const [first, ...rest] = poster ? [poster, ...youtubeThumbnailUrls(videoId)] : youtubeThumbnailUrls(videoId);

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
            <VideoPosterButton
              src={first}
              fallbacks={rest}
              /* The focus was chosen on the uploaded still, not on YouTube's thumbnails. */
              position={poster ? posterPos : ""}
              title={title}
              fill
              onPlay={() => setPlaying(true)}
            />
          )}
        </div>
      </div>
    </section>
  );
}
