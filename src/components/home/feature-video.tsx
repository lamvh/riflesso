"use client";

import { useRef, useState } from "react";

import { SectionHeading } from "./section-heading";
import { VideoPosterButton } from "./video-poster-button";

/**
 * A homepage section that plays one film with sound, at the visitor's choice:
 * nothing autoplays, the browser's own controls handle play, seek, volume and
 * full screen. Edge to edge inside the page gutter, like the Banner section.
 *
 * With a poster, only that still loads (sharp, through the image optimiser);
 * the file itself is not touched until play is pressed. Without one, only the
 * file's metadata loads up front and `#t=0.001` asks the browser to show the
 * first frame instead of a blank box (iOS Safari otherwise draws nothing).
 *
 * Sections set to autoplay use FeatureAmbientVideo instead.
 */
export function FeatureVideo({
  heading,
  src,
  poster,
  posterPos,
}: {
  heading: string;
  src: string;
  poster: string;
  /** Focus of the still when the 85vh cap crops it; "" is the centre. */
  posterPos: string;
}) {
  const video = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);
  const title = heading.trim() || "Film";
  const cover = Boolean(poster) && !playing;

  /* play() inside the click itself, so iOS Safari allows playback with sound. */
  const play = () => {
    void video.current?.play().catch(() => {});
    setPlaying(true);
  };

  return (
    <section className="rfl-reveal pt-[70px]">
      {heading.trim() && <SectionHeading>{heading}</SectionHeading>}
      <div className="relative px-5">
        {cover && <VideoPosterButton src={poster} position={posterPos} title={title} fill={false} onPlay={play} />}
        <video
          ref={video}
          src={poster ? src : `${src}#t=0.001`}
          controls={!cover}
          playsInline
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
