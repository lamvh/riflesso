"use client";

import { formatPosition, parsePosition } from "@/lib/content/hero-crop";

import { CoverImage } from "./cover-image";
import { AnchorGrid, FocusPicker } from "./focus-point-picker";
import { Button } from "./ui/controls";
import { FieldLabel } from "./ui/fields";

/** Unset focus: the middle of the picture, as object-fit: cover draws it by default. */
const CENTRE = "50% 50%";

/**
 * Choosing which part of a Video section's poster stays in frame. The whole
 * still with its focus point on the left; on the right the still as the
 * homepage frames it (16:9, the YouTube player's shape — a file video's still
 * is only cropped when it is taller than the screen allows).
 */
export function SectionVideoPosterFocus({
  poster,
  position,
  label,
  onChange,
}: {
  poster: string;
  position: string;
  label: string;
  onChange: (position: string) => void;
}) {
  const focus = position.trim() || CENTRE;
  const point = parsePosition(focus);

  return (
    <div className="mt-[4px] grid max-w-[760px] items-start gap-[16px] rounded-[8px] border border-line bg-paper p-[12px] md:grid-cols-2">
      <div className="flex min-w-0 flex-col gap-[8px]">
        <FieldLabel>Poster · click or drag where the focus should be</FieldLabel>
        <div className="overflow-hidden rounded-[6px] bg-well">
          <FocusPicker
            src={poster}
            point={point}
            label={`${label} poster focus`}
            onPick={(x, y) => onChange(formatPosition(x, y))}
          />
        </div>
      </div>

      <div className="flex min-w-0 flex-col gap-[8px]">
        <FieldLabel>On the homepage</FieldLabel>
        <span className="relative block aspect-video overflow-hidden rounded-[6px] bg-black">
          <CoverImage src={poster} pos={focus} />
        </span>
        <div className="flex flex-wrap items-start gap-[12px]">
          <AnchorGrid value={focus} onPick={onChange} />
          <div className="flex min-w-[160px] flex-1 flex-col gap-[6px] font-sans text-[12px] leading-[140%] text-graphite">
            <span className="tabular-nums">Focus {focus}</span>
            <span>Arrow keys nudge the point (Shift for bigger steps).</span>
            {position.trim() && (
              <span>
                <Button size="sm" variant="ghost" onClick={() => onChange("")}>
                  Back to centre
                </Button>
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
