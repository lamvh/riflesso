/** Album kinds, the vocabulary the homepage sections source their rows from. */
export const ALBUM_KINDS = [
  "Editorial",
  "Campaign",
  "Couture",
  "Fashion Week",
  "New Signing",
] as const;

export type AlbumKind = (typeof ALBUM_KINDS)[number];

import type { Territory } from "@/lib/territories";

export { TERRITORIES, type Territory } from "@/lib/territories";

export type Credit = { name: string; role: string };

/**
 * One published set of images. Every card on a homepage row is an album: a
 * publication or brand, the frames behind it, and who worked on them.
 */
export type Album = {
  id: string;
  title: string;
  kind: AlbumKind;
  /** Every frame of the set, cover first. A standalone frame has just the one. */
  frames: string[];
  cover: string;
  /** CSS object-position for the cover crop. */
  pos: string;
  /** Video covers are previewed with a <video>, not an <img>. */
  video?: boolean;
  live: boolean;
  /** Whether the album is eligible for a homepage row. */
  home: boolean;
  credits: Credit[];
};

export type AdminArtist = {
  id: string;
  name: string;
  /** Category ids, in the order the editor picked them. */
  categoryIds: string[];
  territory: Territory;
  image: string;
  pos: string;
  live: boolean;
  bio: string;
};

export type CategoryRow = { id: string; name: string; visible: boolean };

export type Slide = {
  id: string;
  pub: string;
  /** Rendered as one running line under the banner. */
  credit: string;
  src: string;
  /** Desktop crop (CSS object-position); the base the other screens fall back to. */
  pos: string;
  /** Tablet crop; '' follows desktop. */
  posTablet: string;
  /** Mobile crop; '' follows tablet. */
  posMobile: string;
  /** Crop of the tile in the strip under the banner; '' follows desktop. */
  posThumb: string;
  /** Caption colour, flipped to black over light imagery. */
  ink: string;
  /** Kept in the dashboard, left out of the banner. */
  hidden: boolean;
};

export const BLOCK_KINDS = ["Scroll row", "Full-bleed", "Banner", "Video"] as const;
export type BlockKind = (typeof BLOCK_KINDS)[number];

/** A homepage section, in the order it appears down the page. */
export type Block = {
  id: string;
  label: string;
  kind: BlockKind;
  source: AlbumKind;
  on: boolean;
  /** The album a Full-bleed section fronts; null picks the first of its kind. */
  albumId: string | null;
  /** The image a Banner section shows, or the mp4 / webm a Video section plays. */
  image: string;
  /**
   * A Video section's still, shown until play is pressed. Empty or absent: the
   * YouTube thumbnail, or the file's first frame. Optional so content saved
   * before posters existed (drafts, history) still reads.
   */
  poster?: string;
  /**
   * Which part of the poster stays in frame, as a CSS object-position
   * ("x% y%"). Empty or absent: the centre.
   */
  posterPos?: string;
  /**
   * A Video section plays by itself, muted and looping, while on screen.
   * Absent (content from before the option) means off.
   */
  autoplay?: boolean;
  /**
   * A Video section fills the whole screen, edge to edge (implies autoplay).
   * At the top of the page the masthead floats over it, as over the hero.
   * Absent (content from before the option) means off.
   */
  fullscreen?: boolean;
  /**
   * A full-screen Video section that opens the page is left in one go: a light
   * scroll glides to the next section (and back up to the top). Absent = off.
   */
  scrollPast?: boolean;
};

/**
 * The activity feed, newest first. It records what this session actually did —
 * there is no edit history behind the dashboard to read, and a feed of invented
 * events would be worse than a short honest one.
 */
export type Activity = string[];
