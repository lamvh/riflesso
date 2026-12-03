"use client";

import type { ReactNode } from "react";

import { Switch } from "./ui/controls";
import { ChevronDownIcon } from "./ui/icons";
import { DragHandle, SortableItem } from "./ui/sortable-list";

/**
 * One row of "Page sections", folded to a single line: handle, thumbnail,
 * name with a short summary, the show switch and a trailing action (by default
 * the chevron that opens the row's settings below it).
 */
export function SectionRowShell({
  id,
  name,
  meta,
  warning,
  thumb,
  on,
  onToggle,
  open = false,
  onOpenChange,
  trailing,
  children,
}: {
  id: string;
  name: string;
  /** One short line: layout, source, playback. */
  meta: string;
  /** Shown as a small badge, e.g. a section with nothing to show yet. */
  warning?: string;
  thumb: ReactNode;
  on: boolean;
  onToggle: () => void;
  open?: boolean;
  /** Absent: the row has no settings to open. */
  onOpenChange?: (open: boolean) => void;
  /** Replaces the chevron (the hero row links to its own screen instead). */
  trailing?: ReactNode;
  children?: ReactNode;
}) {
  const title = name.trim() || "Untitled section";

  return (
    <SortableItem
      id={id}
      className={`border-b border-line last:border-b-0 ${on ? "bg-paper" : "bg-hover"} ${open ? "bg-paper!" : ""}`}
    >
      {({ handleProps }) => (
        <>
          <div className="flex items-center gap-[10px] px-[10px] py-[8px]">
            <DragHandle label={`Drag ${title} to reorder`} handleProps={handleProps} />
            <div className={`h-[36px] w-[56px] shrink-0 overflow-hidden rounded-[4px] bg-well ${on ? "" : "opacity-50"}`}>
              {thumb}
            </div>

            <button
              type="button"
              disabled={!onOpenChange}
              onClick={() => onOpenChange?.(!open)}
              className="min-w-0 flex-1 cursor-pointer text-left disabled:cursor-default"
            >
              <span
                className={`block truncate font-sans text-[14px] leading-[125%] font-bold tracking-[-0.2px] ${
                  on ? "text-ink" : "text-graphite"
                } ${name.trim() ? "" : "italic"}`}
              >
                {title}
              </span>
              <span className="mt-[2px] flex items-center gap-[6px] font-sans text-[12px] leading-[130%] text-graphite">
                <span className="truncate">{meta}</span>
                {warning && (
                  <span className="shrink-0 rounded-[4px] bg-draft/15 px-[5px] py-[1px] text-[11px] font-medium text-draft">
                    {warning}
                  </span>
                )}
              </span>
            </button>

            <Switch on={on} label={`Show ${title} on the homepage`} onClick={onToggle} />
            {trailing ??
              (onOpenChange && (
                <button
                  type="button"
                  aria-expanded={open}
                  aria-label={`${open ? "Close" : "Open"} settings for ${title}`}
                  onClick={() => onOpenChange(!open)}
                  className="flex h-[28px] w-[28px] shrink-0 cursor-pointer items-center justify-center rounded-[6px] text-graphite transition-colors hover:bg-hover hover:text-ink"
                >
                  <span className={`transition-transform duration-150 ${open ? "rotate-180" : ""}`}>
                    <ChevronDownIcon />
                  </span>
                </button>
              ))}
          </div>

          {open && children && (
            <div className="border-t border-line px-[12px] pt-[12px] pb-[12px] sm:pl-[44px]">{children}</div>
          )}
        </>
      )}
    </SortableItem>
  );
}

/** A labelled line of a row's settings: short label on the left, controls on the right. */
export function SettingLine({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid grid-cols-1 gap-x-[12px] gap-y-[4px] sm:grid-cols-[72px_minmax(0,1fr)] sm:items-center">
      <span className="font-sans text-[12px] leading-none font-medium text-graphite">{label}</span>
      <div className="flex min-w-0 flex-wrap items-center gap-[6px]">{children}</div>
    </div>
  );
}
