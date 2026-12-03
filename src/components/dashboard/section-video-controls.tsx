"use client";

/* eslint-disable @next/next/no-img-element */

import { useState } from "react";

import type { AdminAction } from "@/lib/dashboard/admin-reducer";
import type { Block } from "@/lib/dashboard/admin-types";
import { isVideoSrc } from "@/lib/media-src";
import { youtubeThumbnailUrl, youtubeVideoId } from "@/lib/youtube-video";

import { SectionVideoPosterFocus } from "./section-video-poster-focus";
import { SettingLine } from "./section-row-shell";
import { Switch, buttonClass } from "./ui/controls";
import { MediaDropZone } from "./ui/media-drop-zone";
import { MediaLibraryButton } from "./ui/media-library-picker";
import { UploadButton } from "./ui/upload-button";

/** What a Video section accepts as a file; the upload route stores these as they arrive. */
const VIDEO_TYPES = "video/mp4,video/webm";

const SMALL = buttonClass("secondary", "sm");
const SMALL_GHOST = buttonClass("ghost", "sm");

const LINK_FIELD =
  "h-[28px] min-w-0 flex-1 rounded-[6px] border border-line bg-paper px-[10px] font-sans text-[13px] text-ink outline-none placeholder:text-subtle focus:border-ink";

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

/** A Video section's settings: its film, poster and playback, one line each. */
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
    <>
      <SettingLine label="Video">
        <form
          className="flex min-w-[180px] flex-1"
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
            placeholder="YouTube link"
            aria-label={`YouTube link for ${block.label || "the video section"}`}
            className={LINK_FIELD}
          />
        </form>
        <UploadButton accept={VIDEO_TYPES} onUploaded={setVideo} className={SMALL}>
          {isVideoSrc(block.image) ? "Replace file" : "Upload file"}
        </UploadButton>
        <MediaLibraryButton videos onPick={setVideo} className={SMALL}>
          Library
        </MediaLibraryButton>
        {block.image && (
          <button type="button" className={SMALL_GHOST} onClick={() => setVideo("")}>
            Remove
          </button>
        )}
      </SettingLine>

      <SettingLine label="Poster">
        <UploadButton onUploaded={setPoster} className={SMALL}>
          {poster ? "Replace" : "Upload"}
        </UploadButton>
        <MediaLibraryButton onPick={setPoster} className={SMALL}>
          Library
        </MediaLibraryButton>
        {poster && (
          <button type="button" className={SMALL} aria-expanded={cropping} onClick={() => setCropping(!cropping)}>
            {cropping ? "Done" : "Crop"}
          </button>
        )}
        {poster && (
          <button type="button" className={SMALL_GHOST} onClick={() => setPoster("")}>
            Remove
          </button>
        )}
      </SettingLine>
      {poster && cropping && (
        <SectionVideoPosterFocus
          poster={poster}
          position={block.posterPos ?? ""}
          label={block.label || "Video section"}
          onChange={(position) => dispatch({ type: "block/setPosterPos", index, position })}
        />
      )}

      <SettingLine label="Playback">
        <LabelledSwitch
          label="Autoplay"
          on={block.autoplay === true}
          onClick={() => dispatch({ type: "block/setAutoplay", index, autoplay: !block.autoplay })}
        />
        <LabelledSwitch
          label="Full screen"
          on={block.fullscreen === true}
          onClick={() => dispatch({ type: "block/setFullscreen", index, fullscreen: !block.fullscreen })}
        />
        {/* Only a full-screen film can be scrolled past in one go. */}
        {block.fullscreen && (
          <LabelledSwitch
            label="Scroll past"
            on={block.scrollPast === true}
            onClick={() => dispatch({ type: "block/setScrollPast", index, scrollPast: !block.scrollPast })}
          />
        )}
      </SettingLine>
    </>
  );
}

/** A switch with its name beside it, several to a line. */
function LabelledSwitch({ label, on, onClick }: { label: string; on: boolean; onClick: () => void }) {
  return (
    <span className="mr-[10px] inline-flex items-center gap-[6px]">
      <Switch on={on} label={label} onClick={onClick} />
      <span className="font-sans text-[13px] text-body">{label}</span>
    </span>
  );
}

/** The row's thumbnail; also takes a dropped file. */
export function SectionVideoPreview({ block, index, dispatch }: Props) {
  const setVideo = useSetVideo({ index, dispatch });
  const youtubeId = youtubeVideoId(block.image);
  const dim = block.on ? "" : "opacity-40";

  return (
    <MediaDropZone
      label="Drop"
      accept={VIDEO_TYPES}
      onUploaded={([src]) => setVideo(src)}
      className="h-full w-full overflow-hidden bg-well"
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
