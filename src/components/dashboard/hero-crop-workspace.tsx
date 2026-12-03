"use client";

import { useState, type ReactNode } from "react";

import {
  cropField,
  formatPosition,
  HERO_FALLBACK_OF,
  HERO_SCREEN_INFO,
  HERO_SCREENS,
  parsePosition,
  resolveHeroCrops,
  type HeroScreen,
} from "@/lib/content/hero-crop";
import type { Slide } from "@/lib/dashboard/admin-types";

import { CoverImage } from "./cover-image";
import { AnchorGrid, FocusPicker } from "./focus-point-picker";
import { Button, Segmented } from "./ui/controls";
import { FieldLabel } from "./ui/fields";
import { MediaDropZone } from "./ui/media-drop-zone";

/*
 * Cropping a hero slide for each screen and for its thumbnail. The whole
 * picture sits on the left with the focus point on it (click or drag to move
 * it, arrow keys to nudge); right beside it the slide is rendered at desktop,
 * tablet, phone and thumbnail proportions, so every crop can be checked
 * without leaving the pointer's reach. Empty crops borrow their fallback
 * (tablet → desktop, mobile → tablet, thumbnail → desktop).
 */

type CropPatch = Partial<Pick<Slide, "pos" | "posTablet" | "posMobile" | "posThumb" | "src">>;

const SCREEN_OPTIONS = HERO_SCREENS.map((screen) => ({
  value: screen,
  label: HERO_SCREEN_INFO[screen].label,
}));
/** Desktop gets a row to itself; the tall screens and the thumbnail share the next one at a common height. */
const PREVIEW_ROWS: HeroScreen[][] = [["desktop"], ["tablet", "mobile", "thumbnail"]];

/** Whether a screen has its own crop or borrows the next size up. */
const ownCrop = (slide: Slide, screen: HeroScreen) => screen === "desktop" || Boolean(slide[cropField(screen)]?.trim());

export function HeroCropWorkspace({
  slide,
  onChange,
  aside,
}: {
  slide: Slide;
  onChange: (patch: CropPatch) => void;
  /** Drawn under the previews in the right column (the slide's fields), so the page stays short. */
  aside?: ReactNode;
}) {
  const [screen, setScreen] = useState<HeroScreen>("desktop");
  const crops = resolveHeroCrops(slide);
  const current = parsePosition(crops[screen]);
  const setCrop = (position: string) => onChange({ [cropField(screen)]: position });
  const fallback = HERO_FALLBACK_OF[screen];

  return (
    <div className="grid min-w-0 items-start gap-[20px] lg:grid-cols-2">
      <div className="flex min-w-0 flex-col gap-[14px]">
        <div className="flex flex-wrap items-center justify-between gap-[10px]">
          <Segmented label="Screen to crop" options={SCREEN_OPTIONS} value={screen} onChange={setScreen} />
          <span className="font-sans text-[12px] text-graphite tabular-nums">
            Focus {crops[screen]}
            {!ownCrop(slide, screen) && fallback && ` · same as ${HERO_SCREEN_INFO[fallback].label.toLowerCase()}`}
          </span>
        </div>

        <MediaDropZone
          onUploaded={([src]) => onChange({ src })}
          label="Drop to replace this slide's image"
          className="overflow-hidden rounded-[6px] bg-well"
        >
          <FocusPicker
            src={slide.src}
            point={current}
            label={`${HERO_SCREEN_INFO[screen].label} crop focus`}
            onPick={(x, y) => setCrop(formatPosition(x, y))}
          />
        </MediaDropZone>

        <div className="flex flex-wrap items-center gap-x-[14px] gap-y-[8px]">
          <AnchorGrid value={crops[screen]} onPick={setCrop} />
          <p className="min-w-[160px] flex-1 font-sans text-[12px] leading-[140%] text-subtle">
            Pick an anchor, or click / drag the picture. Arrow keys nudge (Shift for more).
          </p>
          {fallback && ownCrop(slide, screen) && (
            <Button size="sm" variant="ghost" onClick={() => setCrop("")}>
              Use the {HERO_SCREEN_INFO[fallback].label.toLowerCase()} crop
            </Button>
          )}
        </div>
      </div>

      <div className="flex min-w-0 flex-col gap-[8px]">
        <FieldLabel>Preview · click a screen to crop it</FieldLabel>
        {PREVIEW_ROWS.map((row) => (
          <div key={row.join("-")} className="flex items-start gap-[10px] pt-[2px]">
            {row.map((each) => (
              <ScreenPreview
                key={each}
                slide={slide}
                screen={each}
                position={crops[each]}
                own={ownCrop(slide, each)}
                active={each === screen}
                onSelect={() => setScreen(each)}
              />
            ))}
          </div>
        ))}
        {aside && <div className="mt-[10px] border-t border-line pt-[14px]">{aside}</div>}
      </div>
    </div>
  );
}

/** The slide as the banner draws it on one screen, scaled down. */
function ScreenPreview({
  slide,
  screen,
  position,
  own,
  active,
  onSelect,
}: {
  slide: Slide;
  screen: HeroScreen;
  position: string;
  own: boolean;
  active: boolean;
  onSelect: () => void;
}) {
  const info = HERO_SCREEN_INFO[screen];
  const ratio = info.width / info.height;
  /* The thumbnail is small enough to draw at its real size (square corners,
     as in the strip). Screens grow in proportion to their aspect ratio, which
     gives them the same height, so the row fits its column whatever the width.
     Every frame keeps its real aspect ratio. */
  const actualSize = screen === "thumbnail";
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onSelect}
      className="flex min-w-0 cursor-pointer flex-col gap-[6px] text-left"
      style={actualSize ? { flex: "none", width: info.width } : { flex: `${ratio} 1 0` }}
    >
      <span
        className={`relative block overflow-hidden bg-well transition-shadow ${actualSize ? "" : "rounded-[6px]"} ${
          active ? "shadow-[0_0_0_2px_var(--color-ink)]" : "opacity-80 hover:opacity-100"
        }`}
        style={{ aspectRatio: `${info.width} / ${info.height}` }}
      >
        <CoverImage src={slide.src} pos={position} />
        {slide.src && screen !== "thumbnail" && (
          <span className="absolute inset-x-0 bottom-0 flex justify-center bg-linear-to-t from-black/40 to-transparent px-[6px] pt-[18px] pb-[6px]">
            <span className="truncate font-serif text-[8px] leading-[120%]" style={{ color: slide.ink }}>
              {slide.credit} <em>{slide.pub}</em>
            </span>
          </span>
        )}
      </span>
      <span className="flex flex-col gap-[2px] font-sans text-[12px] leading-[120%]">
        <span className={active ? "font-bold" : "font-medium text-graphite"}>{info.label}</span>
        <span className="text-[11px] text-subtle tabular-nums">
          {info.width}×{info.height}
          {own ? "" : " · inherited"}
        </span>
      </span>
    </button>
  );
}
