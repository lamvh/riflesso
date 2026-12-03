"use client";

/* eslint-disable @next/next/no-img-element */

import { useEffect, useRef, useState } from "react";

import { optimizedImgProps } from "@/lib/optimized-img-props";

import { SectionHeading } from "./section-heading";
import { useVideoAutoplay } from "./use-video-autoplay";

/**
 * A Video section set to autoplay, with an uploaded mp4 / webm: nothing but
 * the film, edge to edge across the page (no gutter, no controls, no play
 * button). It plays muted and looping while half of it is on screen and pauses
 * when scrolled away — browsers only autoplay muted video, so it has no sound.
 *
 * The poster (focused as the editor set it) covers the frame until the first
 * frame plays, and stays for visitors who ask for reduced motion or when the
 * browser refuses to autoplay (iOS Low Power Mode). Without a poster the
 * file's first frame stands in.
 */
export function FeatureAmbientVideo({
  heading,
  src,
  poster,
  posterPos,
}: {
  heading: string;
  src: string;
  poster: string;
  posterPos: string;
}) {
  const video = useRef<HTMLVideoElement>(null);
  /** The first frame has played, so the still can go. */
  const [started, setStarted] = useState(false);
  const { ref: frame, play } = useVideoAutoplay<HTMLDivElement>(true);
  const title = heading.trim() || "Film";

  useEffect(() => {
    const element = video.current;
    if (!element) return;
    if (play) {
      /* Set again here: React does not keep the muted attribute in sync. */
      element.muted = true;
      void element.play().catch(() => {});
    } else {
      element.pause();
    }
  }, [play]);

  return (
    <section className="rfl-reveal pt-[70px]">
      {heading.trim() && <SectionHeading>{heading}</SectionHeading>}
      <div ref={frame} className="relative w-full overflow-hidden bg-black">
        <video
          ref={video}
          src={poster ? src : `${src}#t=0.001`}
          muted
          loop
          playsInline
          disablePictureInPicture
          preload="metadata"
          aria-label={title}
          tabIndex={-1}
          onPlaying={() => setStarted(true)}
          className="pointer-events-none block h-auto max-h-[100vh] w-full object-cover"
        />
        {poster && !started && (
          <img
            {...optimizedImgProps(poster, "100vw")}
            alt=""
            draggable={false}
            style={posterPos.trim() ? { objectPosition: posterPos } : undefined}
            className="pointer-events-none absolute inset-0 h-full w-full object-cover"
          />
        )}
      </div>
    </section>
  );
}
