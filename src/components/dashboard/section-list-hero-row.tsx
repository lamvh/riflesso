"use client";

import Link from "next/link";

import { HERO_ROW_ID } from "@/lib/content/home-hero-position";
import { VIEW_HREF } from "@/lib/dashboard/admin-views";

import { IconButton, Switch } from "./ui/controls";
import { ArrowDownIcon, ArrowUpIcon } from "./ui/icons";
import { DragHandle, SortableItem } from "./ui/sortable-list";

/**
 * The hero banner's row in "Page sections": it is ordered with the sections
 * (drag or arrows) so a section can open the page above it. Its slides and
 * settings are edited on Site → Hero banner; here it only moves and shows.
 */
export function SectionListHeroRow({
  shown,
  slideCount,
  canMoveUp,
  canMoveDown,
  onToggle,
  onMove,
}: {
  shown: boolean;
  slideCount: number;
  canMoveUp: boolean;
  canMoveDown: boolean;
  onToggle: () => void;
  onMove: (delta: -1 | 1) => void;
}) {
  const status = !shown
    ? "Hidden from the homepage"
    : slideCount === 0
      ? "Rotating slides · no slides yet, so it is left off the page"
      : `Rotating slides · ${slideCount} ${slideCount === 1 ? "slide" : "slides"}`;

  return (
    <SortableItem
      id={HERO_ROW_ID}
      className={`flex items-center gap-[12px] border-b border-line px-[12px] py-[12px] last:border-b-0 ${
        shown ? "bg-paper" : "bg-hover"
      }`}
    >
      {({ handleProps }) => (
        <>
          <DragHandle label="Drag Hero banner to reorder" handleProps={handleProps} />
          <Switch on={shown} label="Show Hero banner on the homepage" onClick={onToggle} />

          <div className="min-w-0 flex-1">
            <p
              className={`truncate font-sans text-[15px] leading-[125%] font-bold tracking-[-0.3px] ${
                shown ? "text-ink" : "text-graphite"
              }`}
            >
              Hero banner
            </p>
            <p className="mt-[3px] truncate font-sans text-[13px] leading-[130%] text-graphite">
              {status} ·{" "}
              <Link href={VIEW_HREF.hero} className="underline-offset-2 hover:text-ink hover:underline">
                Edit slides
              </Link>
            </p>
          </div>

          <div className="flex shrink-0">
            <IconButton label="Move Hero banner up" disabled={!canMoveUp} onClick={() => onMove(-1)}>
              <ArrowUpIcon />
            </IconButton>
            <IconButton label="Move Hero banner down" disabled={!canMoveDown} onClick={() => onMove(1)}>
              <ArrowDownIcon />
            </IconButton>
          </div>
        </>
      )}
    </SortableItem>
  );
}
