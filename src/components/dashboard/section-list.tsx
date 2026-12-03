"use client";

import Link from "next/link";
import { Fragment, useState } from "react";

import { HERO_ROW_ID, clampHeroPosition, homeOrderIds } from "@/lib/content/home-hero-position";
import type { AdminAction } from "@/lib/dashboard/admin-reducer";
import type { Album, Block } from "@/lib/dashboard/admin-types";

import { SectionAddMenu } from "./section-add-menu";
import { SectionListHeroRow } from "./section-list-hero-row";
import { SectionRow } from "./section-row";
import { buttonClass } from "./ui/controls";
import { Panel } from "./ui/panel";
import { SortableList } from "./ui/sortable-list";

/**
 * Homepage → Page sections: every section, with the hero banner slotted in at
 * its place, one compact line each. A row opens to its settings (one at a
 * time); a newly added section opens on its own.
 */
export function SectionList({
  blocks,
  albums,
  heroPosition,
  heroShown,
  heroSlideCount,
  heroThumb,
  onToggleHero,
  dispatch,
}: {
  blocks: Block[];
  albums: Album[];
  /** Sections above the hero banner; see home-hero-position.ts. */
  heroPosition: number;
  heroShown: boolean;
  heroSlideCount: number;
  heroThumb?: { src: string; pos: string };
  onToggleHero: () => void;
  dispatch: (action: AdminAction) => void;
}) {
  const [openId, setOpenId] = useState<string | null>(null);
  /* A section just added (the list grew) opens so it can be filled in. */
  const [seenCount, setSeenCount] = useState(blocks.length);
  if (blocks.length !== seenCount) {
    setSeenCount(blocks.length);
    if (blocks.length > seenCount) setOpenId(blocks[blocks.length - 1].id);
  }

  const live = blocks.filter((block) => block.on).length;
  /* The banner is a row of this list too, so every row has a place in the combined order. */
  const heroRow = clampHeroPosition(heroPosition, blocks.length);
  const rowOf = (index: number) => (index < heroRow ? index : index + 1);
  const lastRow = blocks.length;
  const heroItem = (
    <SectionListHeroRow
      key={HERO_ROW_ID}
      shown={heroShown}
      slideCount={heroSlideCount}
      thumb={heroThumb}
      onToggle={onToggleHero}
    />
  );

  return (
    <Panel
      title="Page sections"
      description={`${live} of ${blocks.length} showing`}
      action={
        <div className="flex gap-[6px]">
          <SectionAddMenu dispatch={dispatch} />
          <Link href="/dashboard/albums" className={buttonClass("ghost", "sm")}>
            Albums
          </Link>
        </div>
      }
      bodyClassName=""
    >
      <SortableList
        ids={homeOrderIds(
          blocks.map((block) => block.id),
          heroRow,
        )}
        onReorder={(from, to) => dispatch({ type: "home/reorder", from, to })}
      >
        <ul>
          {heroRow === 0 && heroItem}
          {blocks.map((block, index) => (
            <Fragment key={block.id}>
              <SectionRow
                block={block}
                index={index}
                albums={albums}
                open={openId === block.id}
                onOpenChange={(open) => setOpenId(open ? block.id : null)}
                canMoveUp={rowOf(index) > 0}
                canMoveDown={rowOf(index) < lastRow}
                onMove={(delta) =>
                  dispatch({ type: "home/reorder", from: rowOf(index), to: rowOf(index) + delta })
                }
                dispatch={dispatch}
              />
              {index === heroRow - 1 && heroItem}
            </Fragment>
          ))}
        </ul>
      </SortableList>
    </Panel>
  );
}
