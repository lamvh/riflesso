"use client";

import { useEffect, useRef, useState } from "react";

import { commandYoutubePlayer, youtubeEmbedUrl, youtubeThumbnailUrls } from "@/lib/youtube-video";

import { SectionHeading } from "./section-heading";
import { useVideoAutoplay } from "./use-video-autoplay";
import { VideoPosterButton } from "./video-poster-button";

/**
 * A homepage Video section backed by a YouTube link. Until the visitor presses
 * play it is only a still and a button — no YouTube script, no cookies,
 * nothing heavy on page load. The still is the editor's uploaded poster when
 * there is one, otherwise YouTube's sharpest thumbnail for the video. Pressing
 * play swaps in the privacy-enhanced (youtube-nocookie) player, already playing.
 *
 * With `autoplay` the player is put in muted and looping the first time half
 * of the section is on screen (nothing of YouTube loads before that), and is
 * paused and resumed as it scrolls out and back. Sound is the visitor's
 * choice, from YouTube's own controls. Reduced motion keeps press-to-play.
 */
export function FeatureYoutubeVideo({
  heading,
  videoId,
  startSeconds,
  poster,
  posterPos,
  autoplay: autoplayWanted,
}: {
  heading: string;
  videoId: string;
  startSeconds: number;
  poster: string;
  /** Focus of the uploaded still in the 16:9 frame; "" is the centre. */
  posterPos: string;
  autoplay: boolean;
}) {
  /** The visitor pressed play: the player with sound. */
  const [playing, setPlaying] = useState(false);
  /** The muted, looping player has been put in (stays in once there). */
  const [ambient, setAmbient] = useState(false);
  /** The ambient player has loaded, so the still can go. */
  const [ready, setReady] = useState(false);
  const player = useRef<HTMLIFrameElement>(null);
  const { ref: frame, play: inView } = useVideoAutoplay<HTMLDivElement>(autoplayWanted);

  /* The first time it scrolls into view, the muted player goes in (and stays). */
  if (inView && !playing && !ambient) setAmbient(true);

  /* After that, scrolling pauses and resumes it, until the visitor presses play. */
  useEffect(() => {
    if (!playing && ambient && ready) commandYoutubePlayer(player.current, inView ? "playVideo" : "pauseVideo");
  }, [inView, ambient, ready, playing]);

  const title = heading.trim() || "Film";
  const [first, ...rest] = poster ? [poster, ...youtubeThumbnailUrls(videoId)] : youtubeThumbnailUrls(videoId);

  return (
    <section className="rfl-reveal pt-[70px]">
      {heading.trim() && <SectionHeading>{heading}</SectionHeading>}
      <div className="px-5">
        <div ref={frame} className="relative aspect-video w-full overflow-hidden bg-black">
          {(playing || ambient) && (
            <iframe
              ref={player}
              src={youtubeEmbedUrl(videoId, startSeconds, { ambient: !playing })}
              title={title}
              allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
              allowFullScreen
              referrerPolicy="strict-origin-when-cross-origin"
              onLoad={() => setReady(true)}
              className="absolute inset-0 h-full w-full border-0"
            />
          )}
          {!playing && !(ambient && ready) && (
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
