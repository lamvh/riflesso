"use client";

/* eslint-disable @next/next/no-img-element */

import { useState } from "react";

import type { AdminAction } from "@/lib/dashboard/admin-reducer";
import type { Block } from "@/lib/dashboard/admin-types";
import { isVideoSrc } from "@/lib/media-src";
import { youtubeThumbnailUrl, youtubeVideoId } from "@/lib/youtube-video";

import { SectionVideoPosterFocus } from "./section-video-poster-focus";
import { Switch } from "./ui/controls";
import { MediaDropZone } from "./ui/media-drop-zone";
import { MediaLibraryButton } from "./ui/media-library-picker";
import { UploadButton } from "./ui/upload-button";

/** What a Video section accepts as a file; the upload route stores these as they arrive. */
const VIDEO_TYPES = "video/mp4,video/webm";

const ACTION =
  "cursor-pointer font-sans text-[12px] font-medium text-graphite underline-offset-2 hover:text-ink hover:underline";

const LINK_FIELD =
  "h-[30px] min-w-0 flex-1 rounded-[6px] border border-line bg-paper px-[10px] font-sans text-[13px] text-ink outline-none placeholder:text-subtle focus:border-ink";

type Props = { block: Block; index: number; dispatch: (action: AdminAction) => void };

/** One setter for both sources: a stored mp4 / webm, or a YouTube link. */
function useSetVideo({ index, dispatch }: Omit<Props, "block">) {
  return (src: string) => {
    if (!src || isVideoSrc(src) || youtubeVideoId(src)) {
      dispatch({ type: "block/setImage", index, image: src });
      return true;
    }
    dispatch({ type: "toast", message: "Use an mp4 / webm file or a YouTube link", tone: "error" });
    return false;
  };
}

/** Upload / library / YouTube link / remove, under a Video section's heading. */
export function SectionVideoControls({ block, index, dispatch }: Props) {
  const setVideo = useSetVideo({ index, dispatch });
  const poster = block.poster ?? "";
  /* Sharp, wide still shown on the page before the video loads. */
  const setPoster = (src: string) => dispatch({ type: "block/setPoster", index, poster: src });
  const [cropping, setCropping] = useState(false);
  const linked = youtubeVideoId(block.image) ? block.image : "";
  const [link, setLink] = useState(linked);
  /* Follow the stored value when it changes elsewhere (upload, undo, restore). */
  const [seen, setSeen] = useState(linked);
  if (seen !== linked) {
    setSeen(linked);
    setLink(linked);
  }

  const applyLink = () => {
    const typed = link.trim();
    if (typed === linked) return;
    if (!typed) {
      if (linked) setVideo("");
      return;
    }
    if (!youtubeVideoId(typed)) {
      dispatch({ type: "toast", message: "That is not a YouTube video link", tone: "error" });
      return;
    }
    setVideo(typed);
  };

  return (
    <div className="mt-[6px] flex flex-col gap-[6px]">
      <form
        className="flex max-w-[420px] gap-[6px]"
        onSubmit={(event) => {
          event.preventDefault();
          applyLink();
        }}
      >
        <input
          type="url"
          value={link}
          onChange={(event) => setLink(event.target.value)}
          onBlur={applyLink}
          placeholder="Paste a YouTube link…"
          aria-label={`YouTube link for ${block.label || "the video section"}`}
          className={LINK_FIELD}
        />
      </form>
      <div className="flex flex-wrap gap-x-[12px] gap-y-[4px]">
        <UploadButton accept={VIDEO_TYPES} onUploaded={setVideo} className={ACTION}>
          {isVideoSrc(block.image) ? "Replace video file" : "Upload video file"}
        </UploadButton>
        <MediaLibraryButton videos onPick={setVideo} className={ACTION}>
          Choose from library
        </MediaLibraryButton>
        {block.image && (
          <button type="button" className={ACTION} onClick={() => setVideo("")}>
            Remove video
          </button>
        )}
      </div>
      <div className="flex flex-wrap items-center gap-x-[12px] gap-y-[4px]">
        <span className="font-sans text-[12px] text-subtle">Poster</span>
        <UploadButton onUploaded={setPoster} className={ACTION}>
          {poster ? "Replace poster" : "Upload poster"}
        </UploadButton>
        <MediaLibraryButton onPick={setPoster} className={ACTION}>
          Choose from library
        </MediaLibraryButton>
        {poster && (
          <button type="button" className={ACTION} aria-expanded={cropping} onClick={() => setCropping(!cropping)}>
            {cropping ? "Done cropping" : "Crop poster"}
          </button>
        )}
        {poster && (
          <button type="button" className={ACTION} onClick={() => setPoster("")}>
            Remove poster
          </button>
        )}
        <span className="font-sans text-[12px] text-subtle">
          {poster ? "shown until play" : "none — uses the video's own thumbnail"}
        </span>
      </div>
      {poster && cropping && (
        <SectionVideoPosterFocus
          poster={poster}
          position={block.posterPos ?? ""}
          label={block.label || "Video section"}
          onChange={(position) => dispatch({ type: "block/setPosterPos", index, position })}
        />
      )}
      <div className="flex flex-wrap items-center gap-x-[8px] gap-y-[4px]">
        <Switch
          on={block.autoplay === true}
          label={`Autoplay ${block.label || "the video section"}`}
          onClick={() => dispatch({ type: "block/setAutoplay", index, autoplay: !block.autoplay })}
        />
        <span className="font-sans text-[12px] text-graphite">Autoplay</span>
        <span className="font-sans text-[12px] text-subtle">
          {block.autoplay
            ? youtubeVideoId(block.image)
              ? "video only, edge to edge — muted, looping, no controls (YouTube still shows its title and logo at moments)"
              : "video only, edge to edge — muted, looping, no controls, plays while on screen"
            : "off — a player the visitor presses play on, with sound"}
        </span>
      </div>
      <div className="flex flex-wrap items-center gap-x-[8px] gap-y-[4px]">
        <Switch
          on={block.fullscreen === true}
          label={`Full screen ${block.label || "the video section"}`}
          onClick={() => dispatch({ type: "block/setFullscreen", index, fullscreen: !block.fullscreen })}
        />
        <span className="font-sans text-[12px] text-graphite">Full screen</span>
        <span className="font-sans text-[12px] text-subtle">
          {block.fullscreen
            ? "fills the whole screen, no heading — move it above the hero banner to open the page, with the logo and header over it"
            : "off — the film keeps its own frame within the page"}
        </span>
      </div>
      {block.fullscreen && (
        <div className="flex flex-wrap items-center gap-x-[8px] gap-y-[4px]">
          <Switch
            on={block.scrollPast === true}
            label={`Scroll past ${block.label || "the video section"} in one go`}
            onClick={() => dispatch({ type: "block/setScrollPast", index, scrollPast: !block.scrollPast })}
          />
          <span className="font-sans text-[12px] text-graphite">Scroll past in one go</span>
          <span className="font-sans text-[12px] text-subtle">
            {block.scrollPast
              ? "when it opens the page, a light scroll glides to the next section (and back up to the top)"
              : "off — the page scrolls freely past the film"}
          </span>
        </div>
      )}
    </div>
  );
}

/** The thumbnail at the end of the row; also takes a dropped file. */
export function SectionVideoPreview({ block, index, dispatch }: Props) {
  const setVideo = useSetVideo({ index, dispatch });
  const youtubeId = youtubeVideoId(block.image);
  const dim = block.on ? "" : "opacity-40";

  return (
    <MediaDropZone
      label="Drop"
      accept={VIDEO_TYPES}
      onUploaded={([src]) => setVideo(src)}
      className="h-[44px] w-[78px] shrink-0 overflow-hidden rounded-[4px] bg-well"
    >
      {block.poster ? (
        <img
          src={block.poster}
          alt=""
          style={block.posterPos?.trim() ? { objectPosition: block.posterPos } : undefined}
          className={`h-full w-full object-cover ${dim}`}
        />
      ) : youtubeId ? (
        <img src={youtubeThumbnailUrl(youtubeId)} alt="" className={`h-full w-full object-cover ${dim}`} />
      ) : (
        isVideoSrc(block.image) && (
          <video
            src={`${block.image}#t=0.001`}
            muted
            playsInline
            preload="metadata"
            className={`h-full w-full object-cover ${dim}`}
          />
        )
      )}
    </MediaDropZone>
  );
}
