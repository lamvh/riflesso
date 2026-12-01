"use client";

import { useRef, type KeyboardEvent, type PointerEvent } from "react";

import { HERO_ANCHORS, parsePosition } from "@/lib/content/hero-crop";

import { CoverImage } from "./cover-image";

/*
 * Choosing which part of a picture stays in frame when it is cropped with
 * object-fit: cover. The whole picture with a focus point (click, drag, arrow
 * keys) and a 3 × 3 pad of anchors; both report a CSS object-position
 * ("x% y%"). Used by the hero slide crops and the Video section poster.
 */

/** The whole picture with the focus point; click, drag or use the arrow keys. */
export function FocusPicker({
  src,
  point,
  label,
  onPick,
}: {
  src: string;
  point: { x: number; y: number };
  /** What is being focused, e.g. "Desktop crop focus"; read out with the coordinates. */
  label: string;
  onPick: (x: number, y: number) => void;
}) {
  const frame = useRef<HTMLDivElement>(null);
  const dragging = useRef(false);

  if (!src) {
    return (
      <div className="aspect-16/10">
        <CoverImage src="" />
      </div>
    );
  }

  const pickAt = (event: PointerEvent<HTMLDivElement>) => {
    const box = frame.current?.getBoundingClientRect();
    if (!box?.width || !box.height) return;
    onPick(((event.clientX - box.left) / box.width) * 100, ((event.clientY - box.top) / box.height) * 100);
  };

  const nudge = (event: KeyboardEvent<HTMLDivElement>) => {
    const step = event.shiftKey ? 10 : 1;
    const moves: Record<string, [number, number]> = {
      ArrowLeft: [-step, 0],
      ArrowRight: [step, 0],
      ArrowUp: [0, -step],
      ArrowDown: [0, step],
    };
    const move = moves[event.key];
    if (!move) return;
    event.preventDefault();
    onPick(point.x + move[0], point.y + move[1]);
  };

  return (
    <div className="flex justify-center bg-sink p-[10px]">
      <div
        ref={frame}
        role="application"
        tabIndex={0}
        aria-roledescription="focus picker"
        aria-label={`${label}: ${point.x}% across, ${point.y}% down. Arrow keys move it.`}
        onPointerDown={(event) => {
          dragging.current = true;
          event.currentTarget.setPointerCapture(event.pointerId);
          pickAt(event);
        }}
        onPointerMove={(event) => dragging.current && pickAt(event)}
        onPointerUp={() => (dragging.current = false)}
        onPointerCancel={() => (dragging.current = false)}
        onKeyDown={nudge}
        className="relative inline-block cursor-crosshair touch-none outline-offset-2 select-none"
      >
        {/* eslint-disable-next-line @next/next/no-img-element -- see CoverImage: any host an editor types */}
        <img src={src} alt="" draggable={false} className="block max-h-[420px] w-auto max-w-full" />
        <span
          aria-hidden
          className="pointer-events-none absolute size-[22px] -translate-1/2 rounded-full border-2 border-white shadow-[0_0_0_1px_rgba(0,0,0,0.5),0_2px_8px_rgba(0,0,0,0.4)]"
          style={{ left: `${point.x}%`, top: `${point.y}%` }}
        >
          <span className="absolute inset-[7px] rounded-full bg-white" />
        </span>
      </div>
    </div>
  );
}

/** Nine anchors as a 3 × 3 pad. */
export function AnchorGrid({ value, onPick }: { value: string; onPick: (position: string) => void }) {
  const active = parsePosition(value);
  return (
    <div
      role="radiogroup"
      aria-label="Crop anchor"
      className="grid w-max grid-cols-3 gap-[3px] rounded-[8px] bg-sink p-[3px]"
    >
      {HERO_ANCHORS.map((anchor) => {
        const point = parsePosition(anchor.value);
        const on = point.x === active.x && point.y === active.y;
        return (
          <button
            key={anchor.value}
            type="button"
            role="radio"
            aria-checked={on}
            aria-label={anchor.label}
            title={anchor.label}
            onClick={() => onPick(anchor.value)}
            className={`flex size-[28px] cursor-pointer items-center justify-center rounded-[6px] transition-colors ${
              on ? "bg-paper shadow-[0_1px_2px_rgba(28,24,16,0.1)]" : "hover:bg-paper/60"
            }`}
          >
            <span className={`size-[7px] rounded-full ${on ? "bg-ink" : "bg-subtle"}`} />
          </button>
        );
      })}
    </div>
  );
}
