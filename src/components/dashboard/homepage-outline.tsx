"use client";

import type { ReactNode } from "react";

import { splitAroundHero } from "@/lib/content/home-hero-position";
import { buildHomeSections, type HomeSectionView } from "@/lib/content/home-page-view";
import type { Album, Block, Slide } from "@/lib/dashboard/admin-types";
import { youtubeThumbnailUrl } from "@/lib/youtube-video";

import { CoverImage } from "./cover-image";
import { PlayIcon } from "./ui/icons";

/*
 * A live miniature of the homepage, built by the same functions the public
 * page renders with (buildHomeSections, splitAroundHero). So it follows every
 * edit as it is made, and shows only what a visitor would see: switched-off
 * and empty sections drop out, the hero appears only with a slide to show, a
 * full-screen film takes a whole screen, and the masthead floats over
 * whatever opens the page. It is a sketch, not a render: no logo, no type.
 */

/** A desktop screen at outline width (16:10). */
const SCREEN = "aspect-[16/10]";

const isFullscreen = (section: HomeSectionView | undefined) =>
  (section?.layout === "video" || section?.layout === "youtube") && section.fullscreen;

/** The still a video section shows before it plays. */
function videoStill(section: Extract<HomeSectionView, { layout: "video" | "youtube" }>) {
  if (section.poster) return <CoverImage src={section.poster} pos={section.posterPos || "50% 50%"} />;
  if (section.layout === "youtube") return <CoverImage src={youtubeThumbnailUrl(section.videoId)} pos="50% 50%" />;
  return <CoverImage src={section.src} pos="50% 50%" video />;
}

function Heading({ text }: { text: string }) {
  return text.trim() ? (
    <p className="truncate px-[6px] pb-[4px] font-sans text-[9px] leading-none font-bold text-ink">{text}</p>
  ) : null;
}

function Badge({ children }: { children: ReactNode }) {
  return (
    <span className="absolute top-[5px] right-[5px] z-[2] rounded-[3px] bg-black/55 px-[4px] py-[2px] font-sans text-[8px] leading-none font-bold text-white">
      {children}
    </span>
  );
}

function OutlineSection({ section }: { section: HomeSectionView }) {
  switch (section.layout) {
    case "rail":
      return (
        <div className="py-[6px]">
          <Heading text={section.heading} />
          <div className="flex gap-[3px] overflow-hidden px-[6px]">
            {section.items.slice(0, 5).map((item, index) => (
              <div key={index} className="relative aspect-[3/4] w-[22%] shrink-0 overflow-hidden rounded-[2px] bg-well">
                <CoverImage src={item.src} video={item.kind === "video"} />
              </div>
            ))}
          </div>
        </div>
      );
    case "feature":
      return (
        <div className="py-[6px]">
          <Heading text={section.heading} />
          <div className="relative mx-[6px] aspect-[16/9] overflow-hidden rounded-[2px] bg-well">
            <CoverImage src={section.item.src} video={section.item.kind === "video"} />
          </div>
        </div>
      );
    case "banner":
      return (
        <div className="py-[6px]">
          <Heading text={section.heading} />
          <div className="relative aspect-[3/1] overflow-hidden bg-well">
            <CoverImage src={section.src} pos="50% 50%" />
          </div>
        </div>
      );
    case "video":
    case "youtube":
      if (section.fullscreen) {
        return (
          <div className={`relative ${SCREEN} overflow-hidden bg-black`}>
            {videoStill(section)}
            <Badge>{section.scrollPast ? "Full screen · Scroll past" : "Full screen"}</Badge>
          </div>
        );
      }
      return (
        <div className="py-[6px]">
          {!section.autoplay && <Heading text={section.heading} />}
          <div
            className={`relative aspect-[16/9] overflow-hidden bg-black ${section.autoplay ? "" : "mx-[6px] rounded-[2px]"}`}
          >
            {videoStill(section)}
            {section.autoplay ? (
              <Badge>Autoplay</Badge>
            ) : (
              <span className="absolute inset-0 z-[2] flex items-center justify-center text-white">
                <PlayIcon size={14} />
              </span>
            )}
          </div>
        </div>
      );
  }
}

/** The masthead strip: floating over imagery that opens the page, on paper otherwise. */
function Masthead({ overImagery }: { overImagery: boolean }) {
  const ink = overImagery ? "bg-white/85" : "bg-ink/70";
  return (
    <div
      className={`absolute inset-x-0 top-0 z-[3] flex h-[14px] items-center justify-between px-[6px] ${
        overImagery ? "bg-gradient-to-b from-black/35 to-transparent" : "border-b border-line bg-paper"
      }`}
    >
      <span className={`h-[3px] w-[14px] rounded-full ${ink}`} />
      <span className={`h-[4px] w-[30px] rounded-full ${ink}`} />
      <span className={`h-[3px] w-[14px] rounded-full ${ink}`} />
    </div>
  );
}

export function HomepageOutline({
  blocks,
  albums,
  slides,
  heroShown,
  heroPosition,
  heroUnderHeader,
}: {
  blocks: Block[];
  albums: Album[];
  slides: Slide[];
  heroShown: boolean;
  heroPosition: number;
  heroUnderHeader: boolean;
}) {
  const visibleSlides = slides.filter((slide) => !slide.hidden && slide.src);
  const [blocksAbove, blocksBelow] = splitAroundHero(blocks, heroPosition);
  const above = buildHomeSections(blocksAbove, albums);
  const below = buildHomeSections(blocksBelow, albums);
  const showHero = heroShown && visibleSlides.length > 0;
  const heroLeads = showHero && above.length === 0;
  const filmLeads = isFullscreen(above[0] ?? (showHero ? undefined : below[0]));
  const imageryLeads = (heroLeads && heroUnderHeader) || filmLeads;
  const first = visibleSlides[0];

  return (
    <div className="relative overflow-hidden rounded-[6px] border border-line bg-paper shadow-sheet">
      <Masthead overImagery={imageryLeads} />
      {/* With nothing to float over, the page starts below the masthead. */}
      {!imageryLeads && <div className="h-[18px]" />}

      {above.map((section) => (
        <OutlineSection key={section.key} section={section} />
      ))}

      {showHero && first && (
        <div className={`relative ${SCREEN} overflow-hidden bg-well`}>
          <CoverImage src={first.src} pos={first.pos} />
          <span
            className="absolute inset-x-0 bottom-[6px] z-[2] text-center font-serif text-[9px] leading-none italic"
            style={{ color: first.ink }}
          >
            {first.pub || "Untitled"}
          </span>
          {visibleSlides.length > 1 && <Badge>{visibleSlides.length} slides</Badge>}
        </div>
      )}

      {below.map((section) => (
        <OutlineSection key={section.key} section={section} />
      ))}

      {above.length + below.length === 0 && !showHero && (
        <p className="px-[10px] py-[24px] text-center font-sans text-[12px] text-graphite">Nothing to show yet</p>
      )}
      <div className="h-[10px]" />
    </div>
  );
}
