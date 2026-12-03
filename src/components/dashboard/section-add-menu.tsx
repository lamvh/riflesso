"use client";

import type { AdminAction } from "@/lib/dashboard/admin-reducer";
import { ALBUM_KINDS, type AlbumKind, type BlockKind } from "@/lib/dashboard/admin-types";

import { SelectField } from "./ui/fields";

/** Each layout and album kind a new section can take, as one option value "layout|kind". */
const CHOICES: { value: string; label: string }[] = [
  ...ALBUM_KINDS.map((kind) => ({ value: `Scroll row|${kind}`, label: `Scrolling row · ${kind} albums` })),
  ...ALBUM_KINDS.map((kind) => ({ value: `Full-bleed|${kind}`, label: `Full-width feature · ${kind} album` })),
  { value: "Banner|Editorial", label: "Banner image" },
  { value: "Video|Editorial", label: "Video · YouTube link or mp4 / webm" },
];

/**
 * Adds a homepage section of any layout at the bottom of the list; the editor
 * then names it, fills it and drags it into place. Picking an option adds it
 * at once, and the menu goes back to its prompt.
 */
export function SectionAddMenu({ dispatch }: { dispatch: (action: AdminAction) => void }) {
  return (
    <SelectField
      label="Add a section"
      value=""
      onChange={(value) => {
        const [kind, source] = value.split("|") as [BlockKind, AlbumKind];
        if (kind && source) dispatch({ type: "block/add", kind, source });
      }}
      options={[{ value: "", label: "Add section…" }, ...CHOICES]}
    />
  );
}
