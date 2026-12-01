"use client";

import { useEffect, useRef, useState } from "react";

import { SectionHeading } from "./section-heading";
import { useVideoAutoplay } from "./use-video-autoplay";
import { VideoPosterButton } from "./video-poster-button";

/**
 * A homepage section that plays one film with sound, at the visitor's choice:
 * the browser's own controls handle play, seek, volume and full screen. Edge to edge inside the page gutter, like the Banner section.
 *
 * With a poster, only that still loads (sharp, through the image optimiser);
 * the file itself is not touched until play is pressed. Without one, only the
 * file's metadata loads up front and `#t=0.001` asks the browser to show the
 * first frame instead of a blank box (iOS Safari otherwise draws nothing).
 *
 * With `autoplay` the film plays muted and looping while half of it is on
 * screen and pauses when scrolled away; the still covers it until the first
 * frame plays. Browsers only allow muted autoplay, so sound stays the
 * visitor's choice (controls, or pressing the still). Visitors who ask for
 * reduced motion get the press-to-play section instead.
 */
export function FeatureVideo({
  heading,
  src,
  poster,
  posterPos,
  autoplay: autoplayWanted,
}: {
  heading: string;
  src: string;
  poster: string;
  /** Focus of the still when the 85vh cap crops it; "" is the centre. */
  posterPos: string;
  autoplay: boolean;
}) {
  const video = useRef<HTMLVideoElement>(null);
  /** The visitor pressed play: playback with sound, no longer driven by scrolling. */
  const [playing, setPlaying] = useState(false);
  /** The muted autoplay has shown its first frame, so the still can go. */
  const [started, setStarted] = useState(false);
  const { ref: frame, autoplay, play: inView } = useVideoAutoplay<HTMLDivElement>(autoplayWanted);
  const looping = autoplay && !playing;
  const title = heading.trim() || "Film";
  const cover = Boolean(poster) && !playing && !(looping && started);

  /* Muted autoplay follows the scroll until the visitor takes over. */
  useEffect(() => {
    const element = video.current;
    if (!element || !looping) return;
    if (inView) {
      element.muted = true;
      void element.play().catch(() => {});
    } else {
      element.pause();
    }
  }, [looping, inView]);

  /* play() inside the click itself, so iOS Safari allows playback with sound. */
  const play = () => {
    const element = video.current;
    if (element) element.muted = false;
    void element?.play().catch(() => {});
    setPlaying(true);
  };

  return (
    <section className="rfl-reveal pt-[70px]">
      {heading.trim() && <SectionHeading>{heading}</SectionHeading>}
      <div ref={frame} className="relative px-5">
        {cover && <VideoPosterButton src={poster} position={posterPos} title={title} fill={false} onPlay={play} />}
        <video
          ref={video}
          src={poster ? src : `${src}#t=0.001`}
          controls={!cover}
          playsInline
          muted={looping}
          loop={looping}
          onPlaying={() => setStarted(true)}
          preload={poster ? "none" : "metadata"}
          aria-label={title}
          aria-hidden={cover || undefined}
          tabIndex={cover ? -1 : undefined}
          className={
            cover
              ? "pointer-events-none absolute inset-0 h-full w-full opacity-0"
              : "block max-h-[85vh] w-full bg-black object-contain"
          }
        />
      </div>
    </section>
  );
}
