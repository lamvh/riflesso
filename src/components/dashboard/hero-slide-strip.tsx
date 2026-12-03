"use client";

import { resolveHeroCrops } from "@/lib/content/hero-crop";
import type { AdminAction } from "@/lib/dashboard/admin-reducer";
import type { Slide } from "@/lib/dashboard/admin-types";

import { CoverImage } from "./cover-image";
import { PlusIcon } from "./ui/icons";
import { SortableItem, SortableList } from "./ui/sortable-list";

/**
 * The hero slides as a row of thumbnails: click one to edit it, drag to
 * reorder, and the dashed tile at the end adds a slide.
 */
export function HeroSlideStrip({
  slides,
  current,
  dispatch,
}: {
  slides: Slide[];
  current: number;
  dispatch: (action: AdminAction) => void;
}) {
  return (
    <SortableList
      layout="horizontal"
      ids={slides.map((entry) => entry.id)}
      onReorder={(from, to) => dispatch({ type: "list/reorder", list: "slides", from, to })}
    >
      <div className="-mx-[20px] flex gap-[10px] overflow-x-auto px-[20px] pt-[2px] pb-[4px]">
        {slides.map((entry, index) => {
          const active = index === current;
          return (
            <SortableItem key={entry.id} id={entry.id} as="div" className="shrink-0 rounded-[6px]">
              {({ handleProps }) => (
                <button
                  type="button"
                  {...handleProps}
                  aria-pressed={active}
                  aria-roledescription="sortable slide"
                  title="Click to edit, drag to reorder"
                  onClick={() => dispatch({ type: "slide/select", index })}
                  className="flex w-[112px] shrink-0 cursor-pointer touch-manipulation flex-col gap-[6px] text-left"
                >
                  <span
                    className={`relative block aspect-177/110 overflow-hidden rounded-[6px] bg-well transition-opacity ${
                      active ? "shadow-[0_0_0_2px_var(--color-ink)]" : "opacity-60 hover:opacity-100"
                    }`}
                  >
                    <CoverImage src={entry.src} pos={resolveHeroCrops(entry).thumbnail} dim={entry.hidden ? 0.35 : 1} />
                    <span className="absolute top-[4px] left-[4px] rounded-[4px] bg-paper/90 px-[5px] py-[3px] font-sans text-[11px] leading-none font-bold tabular-nums">
                      {index + 1}
                    </span>
                    {entry.hidden && (
                      <span className="absolute right-[4px] bottom-[4px] rounded-[4px] bg-paper/90 px-[5px] py-[3px] font-sans text-[11px] leading-none font-bold">
                        Hidden
                      </span>
                    )}
                  </span>
                  <span
                    className={`truncate font-sans text-[12px] leading-[120%] ${
                      active ? "font-bold" : "font-medium text-graphite"
                    }`}
                  >
                    {entry.pub || "Untitled"}
                  </span>
                </button>
              )}
            </SortableItem>
          );
        })}
        <button
          type="button"
          onClick={() => dispatch({ type: "slide/add" })}
          className="flex aspect-177/110 w-[112px] shrink-0 cursor-pointer flex-col items-center justify-center gap-[4px] self-start rounded-[6px] border border-dashed border-line-strong font-sans text-[12px] font-medium text-graphite transition-colors hover:border-ink hover:text-ink"
        >
          <PlusIcon />
          Add slide
        </button>
      </div>
    </SortableList>
  );
}
