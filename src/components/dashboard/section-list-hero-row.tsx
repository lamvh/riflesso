"use client";

import Link from "next/link";

import { HERO_ROW_ID } from "@/lib/content/home-hero-position";
import { VIEW_HREF } from "@/lib/dashboard/admin-views";

import { CoverImage } from "./cover-image";
import { SectionRowShell } from "./section-row-shell";
import { buttonClass } from "./ui/controls";

/**
 * The hero banner's row in "Page sections": ordered with the sections (drag,
 * or the handle and arrow keys) so a section can open the page above it. Its
 * slides are edited on Site → Hero banner, which the row links to.
 */
export function SectionListHeroRow({
  shown,
  slideCount,
  thumb,
  onToggle,
}: {
  shown: boolean;
  slideCount: number;
  /** The first slide the banner shows, for the row's thumbnail. */
  thumb?: { src: string; pos: string };
  onToggle: () => void;
}) {
  return (
    <SectionRowShell
      id={HERO_ROW_ID}
      name="Hero banner"
      meta={`Slides · ${slideCount}`}
      warning={slideCount === 0 ? "Empty" : undefined}
      thumb={thumb && <CoverImage src={thumb.src} pos={thumb.pos} />}
      on={shown}
      onToggle={onToggle}
      trailing={
        <Link href={VIEW_HREF.hero} className={buttonClass("ghost", "sm")}>
          Edit
        </Link>
      }
    />
  );
}
