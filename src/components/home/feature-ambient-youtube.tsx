"use client";

import { useEffect, useRef, useState } from "react";

import { commandYoutubePlayer, youtubeEmbedUrl, youtubeThumbnailUrls } from "@/lib/youtube-video";

import { SectionHeading } from "./section-heading";
import { useVideoAutoplay } from "./use-video-autoplay";
import { VideoPosterButton } from "./video-poster-button";

/**
 * A Video section set to autoplay, with a YouTube link: a 16:9 frame edge to
 * edge across the page, the player muted, looping and without controls. The
 * page cannot be clicked through to it, so YouTube's hover bar never shows;
 * YouTube itself still shows its title and logo at moments (on load, when
 * paused), which its terms don't allow covering.
 *
 * Nothing of YouTube loads until half of the section is first on screen; it
 * then pauses and resumes as it scrolls out and back. The still (the poster,
 * or YouTube's thumbnail) shows until the player is in, and for visitors who
 * ask for reduced motion, who get press-to-play with sound instead.
 */
export function FeatureAmbientYoutube({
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
  posterPos: string;
}) {
  /** The muted player has been put in (stays in once there). */
  const [ambient, setAmbient] = useState(false);
  /** The player has loaded, so the still can go. */
  const [ready, setReady] = useState(false);
  /** Reduced motion: the visitor pressed play on the still, with sound. */
  const [pressed, setPressed] = useState(false);
  const player = useRef<HTMLIFrameElement>(null);
  const { ref: frame, autoplay, play } = useVideoAutoplay<HTMLDivElement>(true);
  const title = heading.trim() || "Film";
  const [first, ...rest] = poster ? [poster, ...youtubeThumbnailUrls(videoId)] : youtubeThumbnailUrls(videoId);

  /* The first time it scrolls into view, the player goes in. */
  if (play && !ambient) setAmbient(true);

  /* After that, scrolling pauses and resumes it. */
  useEffect(() => {
    if (ambient && ready) commandYoutubePlayer(player.current, play ? "playVideo" : "pauseVideo");
  }, [ambient, ready, play]);

  return (
    <section className="rfl-reveal pt-[70px]">
      {heading.trim() && <SectionHeading>{heading}</SectionHeading>}
      <div ref={frame} className="relative aspect-video w-full overflow-hidden bg-black">
        {pressed ? (
          <iframe
            src={youtubeEmbedUrl(videoId, startSeconds)}
            title={title}
            allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
            allowFullScreen
            referrerPolicy="strict-origin-when-cross-origin"
            className="absolute inset-0 h-full w-full border-0"
          />
        ) : (
          <>
            {ambient && (
              <iframe
                ref={player}
                src={youtubeEmbedUrl(videoId, startSeconds, { ambient: true })}
                title={title}
                allow="autoplay; encrypted-media"
                referrerPolicy="strict-origin-when-cross-origin"
                tabIndex={-1}
                onLoad={() => setReady(true)}
                className="pointer-events-none absolute inset-0 h-full w-full border-0"
              />
            )}
            {!(ambient && ready) && (
              <VideoPosterButton
                src={first}
                fallbacks={rest}
                position={poster ? posterPos : ""}
                /* Autoplaying: just the still until the player is in. Reduced motion: press to play. */
                stillOnly={autoplay}
                title={title}
                fill
                onPlay={() => setPressed(true)}
              />
            )}
          </>
        )}
      </div>
    </section>
  );
}
