"use client";

import Link from "next/link";
import { Fragment } from "react";

import { HERO_ROW_ID, clampHeroPosition, homeOrderIds } from "@/lib/content/home-hero-position";

import type { AdminAction } from "@/lib/dashboard/admin-reducer";
import { ALBUM_KINDS, type Album, type AlbumKind, type Block } from "@/lib/dashboard/admin-types";

import { CoverImage } from "./cover-image";
import { IconButton, Switch, buttonClass } from "./ui/controls";
import { ArrowDownIcon, ArrowUpIcon } from "./ui/icons";
import { MediaDropZone } from "./ui/media-drop-zone";
import { MediaLibraryButton } from "./ui/media-library-picker";
import { Panel } from "./ui/panel";
import { SectionAddMenu } from "./section-add-menu";
import { SectionListHeroRow } from "./section-list-hero-row";
import { SectionAlbumStrip, sectionAlbums, onHomepage } from "./section-album-strip";
import { SectionVideoControls, SectionVideoPreview } from "./section-video-controls";
import { NameInput, SelectField } from "./ui/fields";
import { DragHandle, SortableItem, SortableList } from "./ui/sortable-list";
import { UploadButton } from "./ui/upload-button";

/** Small text buttons under a banner's name. */
const IMAGE_ACTION = "cursor-pointer font-sans text-[12px] font-medium text-graphite underline-offset-2 hover:text-ink hover:underline";

const describe = (block: Block) => {
  switch (block.kind) {
    case "Banner":
      return "Banner image";
    case "Full-bleed":
      return `Full-width feature from ${block.source} albums`;
    case "Scroll row":
      return `Scrolling row of ${block.source} albums`;
    case "Video":
      return "Video — YouTube link or mp4 / webm file";
  }
};

export function SectionList({
  blocks,
  albums,
  heroPosition,
  heroShown,
  heroSlideCount,
  onToggleHero,
  dispatch,
}: {
  blocks: Block[];
  albums: Album[];
  /** Sections above the hero banner; see home-hero-position.ts. */
  heroPosition: number;
  heroShown: boolean;
  heroSlideCount: number;
  onToggleHero: () => void;
  dispatch: (action: AdminAction) => void;
}) {
  const live = blocks.filter((block) => block.on).length;
  /* The banner is a row of this list too, so every row has a place in the combined order. */
  const heroRow = clampHeroPosition(heroPosition, blocks.length);
  const rowOf = (index: number) => (index < heroRow ? index : index + 1);
  const lastRow = blocks.length;
  const moveRow = (from: number, delta: number) => dispatch({ type: "home/reorder", from, to: from + delta });
  const heroItem = (
    <SectionListHeroRow
      key={HERO_ROW_ID}
      shown={heroShown}
      slideCount={heroSlideCount}
      canMoveUp={heroRow > 0}
      canMoveDown={heroRow < lastRow}
      onToggle={onToggleHero}
      onMove={(delta) => moveRow(heroRow, delta)}
    />
  );
  const setImage = (index: number, image: string) => dispatch({ type: "block/setImage", index, image });

  return (
    <Panel
      title="Page sections"
      description={`${live} of ${blocks.length} showing, in page order`}
      action={
        <div className="flex gap-[6px]">
          <SectionAddMenu dispatch={dispatch} />
          <Link href="/dashboard/albums" className={buttonClass("ghost", "sm")}>
            Manage albums
          </Link>
        </div>
      }
      bodyClassName=""
    >
      <SortableList
        ids={homeOrderIds(blocks.map((block) => block.id), heroRow)}
        onReorder={(from, to) => dispatch({ type: "home/reorder", from, to })}
      >
      <ul>
        {heroRow === 0 && heroItem}
        {blocks.map((block, index) => (
          <Fragment key={block.id}>
          <SortableItem
            id={block.id}
            className={`flex items-center gap-[12px] border-b border-line px-[12px] py-[12px] last:border-b-0 ${
              block.on ? "bg-paper" : "bg-hover"
            }`}
          >
            {({ handleProps }) => (
            <>
            <DragHandle label={`Drag ${block.label} to reorder`} handleProps={handleProps} />
            <Switch
              on={block.on}
              label={`Show ${block.label} on the homepage`}
              onClick={() => dispatch({ type: "block/toggle", index })}
            />

            <div className="min-w-0 flex-1">
              {/* Every section is named by the editor; the name is its heading on the page. */}
              <div className="max-w-[320px]">
                <NameInput
                  value={block.label}
                  placeholder={block.kind === "Video" ? "Section heading (optional)" : "Section heading"}
                  size={15}
                  onChange={(label) => dispatch({ type: "block/rename", index, label })}
                />
              </div>
              <p className="mt-[3px] truncate font-sans text-[13px] leading-[130%] text-graphite">
                {block.on ? describe(block) : "Hidden from the homepage"}
                {block.kind === "Banner" && !block.image && " · no image yet, so it is left off the page"}
                {block.kind === "Video" && !block.image && " · no video yet, so it is left off the page"}
              </p>
              {(block.kind === "Scroll row" || block.kind === "Full-bleed") && (
                <div className="mt-[8px] flex flex-wrap gap-[8px]">
                  <SelectField
                    label={`Kind of album ${block.label || "this section"} shows`}
                    value={block.source}
                    onChange={(source) => dispatch({ type: "block/setSource", index, source: source as AlbumKind })}
                    options={ALBUM_KINDS.map((kind) => ({ value: kind, label: `${kind} albums` }))}
                  />
                  {block.kind === "Full-bleed" && (
                  <SelectField
                    label={`Album ${block.label} features`}
                    value={block.albumId ?? ""}
                    onChange={(albumId) => dispatch({ type: "block/setAlbum", index, albumId: albumId || null })}
                    options={[
                      { value: "", label: `Latest ${block.source} album` },
                      ...albums
                        .filter((album) => onHomepage(album) && album.kind === block.source)
                        .map((album) => ({ value: album.id, label: album.title || "Untitled album" })),
                    ]}
                  />
                  )}
                </div>
              )}
              {(block.kind === "Scroll row" || block.kind === "Full-bleed") && (
                <SectionAlbumStrip
                  albums={sectionAlbums(block, albums)}
                  allAlbums={albums}
                  addKind={block.kind === "Scroll row" || !sectionAlbums(block, albums).length ? block.source : undefined}
                  dim={!block.on}
                  dispatch={dispatch}
                />
              )}
              {block.kind === "Banner" && (
                <div className="mt-[6px] flex flex-wrap gap-x-[12px] gap-y-[4px]">
                  <UploadButton onUploaded={(image) => setImage(index, image)} className={IMAGE_ACTION}>
                    {block.image ? "Replace image" : "Upload image"}
                  </UploadButton>
                  <MediaLibraryButton onPick={(image) => setImage(index, image)} className={IMAGE_ACTION}>
                    Choose from library
                  </MediaLibraryButton>
                  {block.image && (
                    <button type="button" className={IMAGE_ACTION} onClick={() => setImage(index, "")}>
                      Remove
                    </button>
                  )}
                </div>
              )}
              {block.kind === "Video" && (
                <SectionVideoControls key={block.id} block={block} index={index} dispatch={dispatch} />
              )}
              <button
                type="button"
                className={`${IMAGE_ACTION} mt-[6px] text-danger hover:text-danger`}
                onClick={() => {
                  /* The albums stay; only the section leaves the page (and can come back from Edit history). */
                  if (window.confirm(`Delete the section "${block.label || "Untitled"}"? Its albums are kept.`)) {
                    dispatch({ type: "block/remove", index });
                  }
                }}
              >
                Delete section
              </button>
            </div>

            {block.kind === "Video" && <SectionVideoPreview block={block} index={index} dispatch={dispatch} />}

            {block.kind === "Banner" ? (
              /* The banner's picture doubles as a drop target for a new one. */
              <MediaDropZone
                label="Drop"
                onUploaded={([image]) => setImage(index, image)}
                className="h-[44px] w-[78px] shrink-0 overflow-hidden rounded-[4px] bg-well"
              >
                {block.image && <CoverImage src={block.image} pos="50% 50%" dim={block.on ? 1 : 0.4} />}
              </MediaDropZone>
            ) : null}

            <div className="flex shrink-0">
              <IconButton
                label={`Move ${block.label} up`}
                disabled={rowOf(index) === 0}
                onClick={() => moveRow(rowOf(index), -1)}
              >
                <ArrowUpIcon />
              </IconButton>
              <IconButton
                label={`Move ${block.label} down`}
                disabled={rowOf(index) === lastRow}
                onClick={() => moveRow(rowOf(index), 1)}
              >
                <ArrowDownIcon />
              </IconButton>
            </div>
            </>
            )}
          </SortableItem>
          {index === heroRow - 1 && heroItem}
          </Fragment>
        ))}
      </ul>
      </SortableList>
    </Panel>
  );
}
