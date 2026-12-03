"use client";

import { HERO_AUTOPLAY_LIMITS, type HeroAutoplay } from "@/lib/content/hero-autoplay";

import { Switch } from "./ui/controls";

const PAUSE_NOTE =
  "Pauses while the thumbnails are hovered, the tab is in the background or the banner is scrolled away; off for visitors who prefer reduced motion.";

/**
 * Auto scroll for the hero banner: on/off and seconds per slide, on one compact
 * line. On the site it holds while the tab is in the background, the banner is
 * scrolled away, the thumbnails are hovered, or the visitor prefers reduced
 * motion; that note is on hover so the line stays quiet.
 */
export function HeroAutoplayControl({
  value,
  disabled,
  onChange,
}: {
  value: HeroAutoplay;
  /** No banner, or a single slide: nothing to scroll through. */
  disabled: boolean;
  onChange: (next: HeroAutoplay) => void;
}) {
  return (
    <div className="flex flex-wrap items-center gap-x-[12px] gap-y-[6px] font-sans text-[13px]" title={PAUSE_NOTE}>
      <span className="flex items-center gap-[8px] font-medium text-body">
        Auto scroll
        <Switch
          on={value.on}
          label="Advance the hero banner automatically"
          onClick={() => onChange({ ...value, on: !value.on })}
        />
      </span>
      <label className={`flex items-center gap-[8px] text-graphite ${value.on ? "" : "opacity-50"}`}>
        every
        <input
          type="range"
          min={HERO_AUTOPLAY_LIMITS.min}
          max={HERO_AUTOPLAY_LIMITS.max}
          step={1}
          value={value.seconds}
          disabled={!value.on}
          aria-label="Seconds per slide"
          onChange={(event) => onChange({ ...value, seconds: Number(event.target.value) })}
          className="w-[120px] accent-[var(--color-ink)]"
        />
        <span className="w-[28px] font-medium text-ink tabular-nums">{value.seconds}s</span>
      </label>
      {disabled && <span className="text-[12px] text-subtle">Needs the banner on and two slides</span>}
    </div>
  );
}
