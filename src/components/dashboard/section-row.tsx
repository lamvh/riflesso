"use client";

import type { AdminAction } from "@/lib/dashboard/admin-reducer";
import { ALBUM_KINDS, type Album, type AlbumKind, type Block } from "@/lib/dashboard/admin-types";
import { youtubeVideoId } from "@/lib/youtube-video";

import { CoverImage } from "./cover-image";
import { SectionAlbumStrip, onHomepage, sectionAlbums } from "./section-album-strip";
import { SectionRowShell, SettingLine } from "./section-row-shell";
import { SectionVideoControls, SectionVideoPreview } from "./section-video-controls";
import { IconButton, buttonClass } from "./ui/controls";
import { NameInput, SelectField } from "./ui/fields";
import { ArrowDownIcon, ArrowUpIcon } from "./ui/icons";
import { MediaDropZone } from "./ui/media-drop-zone";
import { MediaLibraryButton } from "./ui/media-library-picker";
import { UploadButton } from "./ui/upload-button";

const SMALL = buttonClass("secondary", "sm");
const SMALL_GHOST = buttonClass("ghost", "sm");

/** The one-line summary under a section's name. */
function summary(block: Block, albumCount: number): string {
  switch (block.kind) {
    case "Scroll row":
      return `Row · ${block.source} · ${albumCount} ${albumCount === 1 ? "album" : "albums"}`;
    case "Full-bleed":
      return `Feature · ${block.source}`;
    case "Banner":
      return "Banner";
    case "Video": {
      const flags = [
        youtubeVideoId(block.image) ? "YouTube" : "",
        block.autoplay || block.fullscreen ? "Autoplay" : "",
        block.fullscreen ? "Full screen" : "",
        block.fullscreen && block.scrollPast ? "Scroll past" : "",
      ].filter(Boolean);
      return ["Video", ...flags].join(" · ");
    }
  }
}

/** A section with nothing to show is left off the page; the row says so in a word. */
function emptyWarning(block: Block, albumCount: number) {
  if ((block.kind === "Banner" || block.kind === "Video") && !block.image) return "Empty";
  if ((block.kind === "Scroll row" || block.kind === "Full-bleed") && albumCount === 0) return "No albums";
  return undefined;
}

export function SectionRow({
  block,
  index,
  albums,
  open,
  onOpenChange,
  canMoveUp,
  canMoveDown,
  onMove,
  dispatch,
}: {
  block: Block;
  index: number;
  albums: Album[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
  canMoveUp: boolean;
  canMoveDown: boolean;
  onMove: (delta: -1 | 1) => void;
  dispatch: (action: AdminAction) => void;
}) {
  const shown = sectionAlbums(block, albums);
  const fromAlbums = block.kind === "Scroll row" || block.kind === "Full-bleed";
  const setImage = (image: string) => dispatch({ type: "block/setImage", index, image });

  const thumb =
    block.kind === "Video" ? (
      <SectionVideoPreview block={block} index={index} dispatch={dispatch} />
    ) : block.kind === "Banner" ? (
      /* The banner's picture doubles as a drop target for a new one. */
      <MediaDropZone label="Drop" onUploaded={([image]) => setImage(image)} className="h-full w-full">
        {block.image && <CoverImage src={block.image} pos="50% 50%" />}
      </MediaDropZone>
    ) : (
      shown[0] && <CoverImage src={shown[0].cover} pos={shown[0].pos} video={shown[0].video} />
    );

  return (
    <SectionRowShell
      id={block.id}
      name={block.label}
      meta={summary(block, shown.length)}
      warning={emptyWarning(block, shown.length)}
      thumb={thumb}
      on={block.on}
      onToggle={() => dispatch({ type: "block/toggle", index })}
      open={open}
      onOpenChange={onOpenChange}
    >
      <div className="flex flex-col gap-[10px]">
        <SettingLine label="Name">
          <div className="min-w-0 flex-1 sm:max-w-[360px]">
            {/* The name is the section's heading on the page; empty prints none. */}
            <NameInput
              value={block.label}
              placeholder="Heading (optional)"
              size={14}
              onChange={(label) => dispatch({ type: "block/rename", index, label })}
            />
          </div>
        </SettingLine>

        {fromAlbums && (
          <SettingLine label="Albums">
            <SelectField
              label={`Kind of album ${block.label || "this section"} shows`}
              value={block.source}
              onChange={(source) => dispatch({ type: "block/setSource", index, source: source as AlbumKind })}
              options={ALBUM_KINDS.map((kind) => ({ value: kind, label: kind }))}
            />
            {block.kind === "Full-bleed" && (
              <SelectField
                label={`Album ${block.label} features`}
                value={block.albumId ?? ""}
                onChange={(albumId) => dispatch({ type: "block/setAlbum", index, albumId: albumId || null })}
                options={[
                  { value: "", label: "Latest" },
                  ...albums
                    .filter((album) => onHomepage(album) && album.kind === block.source)
                    .map((album) => ({ value: album.id, label: album.title || "Untitled album" })),
                ]}
              />
            )}
          </SettingLine>
        )}
        {fromAlbums && (
          <SectionAlbumStrip
            albums={shown}
            allAlbums={albums}
            addKind={block.kind === "Scroll row" || !shown.length ? block.source : undefined}
            dim={!block.on}
            dispatch={dispatch}
          />
        )}

        {block.kind === "Banner" && (
          <SettingLine label="Image">
            <UploadButton onUploaded={setImage} className={SMALL}>
              {block.image ? "Replace" : "Upload"}
            </UploadButton>
            <MediaLibraryButton onPick={setImage} className={SMALL}>
              Library
            </MediaLibraryButton>
            {block.image && (
              <button type="button" className={SMALL_GHOST} onClick={() => setImage("")}>
                Remove
              </button>
            )}
          </SettingLine>
        )}

        {block.kind === "Video" && (
          <SectionVideoControls key={block.id} block={block} index={index} dispatch={dispatch} />
        )}

        <div className="mt-[2px] flex items-center justify-between border-t border-line pt-[10px]">
          <div className="flex">
            <IconButton label={`Move ${block.label || "section"} up`} disabled={!canMoveUp} onClick={() => onMove(-1)}>
              <ArrowUpIcon />
            </IconButton>
            <IconButton
              label={`Move ${block.label || "section"} down`}
              disabled={!canMoveDown}
              onClick={() => onMove(1)}
            >
              <ArrowDownIcon />
            </IconButton>
          </div>
          <button
            type="button"
            className={buttonClass("danger", "sm")}
            onClick={() => {
              /* The albums stay; only the section leaves the page (and can come back from History). */
              if (window.confirm(`Delete the section "${block.label || "Untitled"}"? Its albums are kept.`)) {
                dispatch({ type: "block/remove", index });
              }
            }}
          >
            Delete section
          </button>
        </div>
      </div>
    </SectionRowShell>
  );
}
