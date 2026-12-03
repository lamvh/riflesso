/*
 * Where the hero banner sits among the homepage sections, set on the dashboard
 * (Homepage → Page sections): the number of sections above it, counted in the
 * dashboard's order with hidden ones included. 0 keeps the banner at the top,
 * which is how the page has always opened. Stored on site_settings
 * (`hero_position`); older rows, drafts and cached reads may lack it, so every
 * read goes through `withHeroPositionDefaults`.
 */

/** The banner's id in the combined, sortable list of sections. */
export const HERO_ROW_ID = "home:hero";

/** A whole, non-negative position from whatever was stored. */
export function withHeroPositionDefaults(value: unknown): number {
  return typeof value === "number" && Number.isFinite(value) ? Math.max(0, Math.floor(value)) : 0;
}

/** The position within a page of `count` sections: never past the last one. */
export const clampHeroPosition = (position: unknown, count: number) =>
  Math.min(withHeroPositionDefaults(position), Math.max(0, count));

/** Sections above the banner, and sections below it, in page order. */
export function splitAroundHero<T>(sections: T[], position: unknown): [above: T[], below: T[]] {
  const at = clampHeroPosition(position, sections.length);
  return [sections.slice(0, at), sections.slice(at)];
}

/** The ids of the combined list: every section, with the banner's row slotted in. */
export function homeOrderIds(sectionIds: string[], position: unknown): string[] {
  const [above, below] = splitAroundHero(sectionIds, position);
  return [...above, HERO_ROW_ID, ...below];
}

/**
 * Moves one row of the combined list (a section or the banner) from `from` to
 * `to`, and returns the sections' new order and the banner's new position.
 */
export function moveInHomeOrder<T extends { id: string }>(
  sections: T[],
  position: unknown,
  from: number,
  to: number,
): { sections: T[]; heroPosition: number } {
  const ids = homeOrderIds(
    sections.map((section) => section.id),
    position,
  );
  const unchanged = { sections, heroPosition: clampHeroPosition(position, sections.length) };
  if (from === to || from < 0 || to < 0 || from >= ids.length || to >= ids.length) return unchanged;

  const [moved] = ids.splice(from, 1);
  ids.splice(to, 0, moved);
  const byId = new Map(sections.map((section) => [section.id, section]));
  return {
    sections: ids.flatMap((id) => (id === HERO_ROW_ID ? [] : [byId.get(id)!])),
    heroPosition: ids.indexOf(HERO_ROW_ID),
  };
}
