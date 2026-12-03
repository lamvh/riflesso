import type {
  ContactCardRecord,
  SiteContent,
  SiteSettings,
  SocialLink,
} from "@/lib/content/site-content-types";

import type { AlbumDraft, ArtistDraft, ToastTone } from "./admin-state";
import type { Activity, AlbumKind, BlockKind, Credit, Slide } from "./admin-types";

/** Edits to an artist or an album, including everything the drawer touches. */
export type RecordAction =
  | { type: "artist/open"; index: number }
  | { type: "artist/toggleLive"; index: number }
  | { type: "artist/save" }
  | { type: "artist/delete" }
  | { type: "album/open"; index: number }
  | { type: "album/toggleHome"; index: number }
  /** A new album for a homepage section: its type set, live, on the homepage, these frames in. */
  | { type: "album/openForSection"; kind: AlbumKind; srcs: string[] }
  /** Swap an album's cover (its first frame) without opening the drawer. */
  | { type: "album/setCover"; id: string; src: string }
  | { type: "album/save" }
  | { type: "album/delete" }
  | { type: "draft/set"; patch: Partial<ArtistDraft & AlbumDraft> }
  | { type: "draft/toggleCat"; id: string }
  | { type: "draft/addCredit" }
  | { type: "draft/setCredit"; index: number; patch: Partial<Credit> }
  | { type: "draft/removeCredit"; index: number }
  | { type: "draft/addShot" }
  | { type: "draft/removeShot"; index: number }
  | { type: "drawer/close" }
  | { type: "draft/appendShots"; srcs: string[] }
  | { type: "draft/reorderShots"; from: number; to: number }
  | { type: "artist/bulkLive"; ids: string[]; live: boolean }
  | { type: "artist/bulkCategory"; ids: string[]; catId: string; add: boolean }
  | { type: "artist/bulkDelete"; ids: string[] }
  | { type: "album/bulkSet"; ids: string[]; patch: { live?: boolean; home?: boolean } }
  | { type: "album/bulkDelete"; ids: string[] };

/** Edits to how the site is arranged rather than to what it holds. */
export type SiteAction =
  | { type: "cat/setNew"; name: string }
  | { type: "cat/add" }
  | { type: "cat/rename"; index: number; name: string }
  | { type: "cat/toggle"; index: number }
  | { type: "cat/move"; index: number; delta: number }
  | { type: "cat/remove"; index: number }
  | { type: "slide/add" }
  | { type: "slide/select"; index: number }
  | { type: "slide/set"; patch: Partial<Slide> }
  | { type: "slide/move"; delta: number }
  | { type: "slide/remove" }
  | { type: "block/toggle"; index: number }
  | { type: "block/setImage"; index: number; image: string }
  /** Which album a Full-bleed section fronts; null = the first of its kind. */
  | { type: "block/setAlbum"; index: number; albumId: string | null }
  /** Move a row of the sections list with the hero banner slotted in (drag or arrows). */
  | { type: "home/reorder"; from: number; to: number }
  /** A new section of any layout, added at the bottom of the page. */
  | { type: "block/add"; kind: BlockKind; source: AlbumKind }
  /** Which kind of album a Scroll row or Full-bleed section draws from. */
  | { type: "block/setSource"; index: number; source: AlbumKind }
  | { type: "block/rename"; index: number; label: string }
  | { type: "block/remove"; index: number }
  /** A Video section's poster image; "" goes back to the automatic still. */
  | { type: "block/setPoster"; index: number; poster: string }
  /** Where a Video section's poster is focused when cropped; "" is the centre. */
  | { type: "block/setPosterPos"; index: number; position: string }
  /** Muted autoplay on scroll for a Video section. */
  | { type: "block/setAutoplay"; index: number; autoplay: boolean }
  /** A Video section fills the whole screen (and so autoplays). */
  | { type: "block/setFullscreen"; index: number; fullscreen: boolean }
  /** A full-screen Video section opening the page is scrolled past in one go. */
  | { type: "block/setScrollPast"; index: number; scrollPast: boolean }
  /** Drag-and-drop: move one row of an ordered list to a new position. */
  | { type: "list/reorder"; list: ReorderableList; from: number; to: number }
  /** A stored file was re-uploaded: point every use of `key` at `url`. */
  | { type: "media/replace"; key: string; url: string; name: string };

export type ReorderableList = "cats" | "blocks" | "slides" | "contacts";

/** Site-wide settings: brand, SEO, About copy, contact cards, footer links. */
export type SettingsAction =
  | { type: "settings/set"; patch: Partial<SiteSettings> }
  | { type: "contact/add" }
  | { type: "contact/set"; index: number; patch: Partial<ContactCardRecord> }
  | { type: "contact/move"; index: number; delta: number }
  | { type: "contact/remove"; index: number }
  | { type: "social/add" }
  | { type: "social/set"; index: number; patch: Partial<SocialLink> }
  | { type: "social/remove"; index: number };

/** Session furniture: the toast, the stored draft, saving. */
export type SessionAction =
  | { type: "toast"; message: string; tone?: ToastTone }
  | { type: "restore"; content: SiteContent; activity: Activity }
  | { type: "hydrated" }
  /** An autosave landed: this content is now what the site shows. */
  | { type: "saved"; revision: number; baseline: string; sentActivity: number }
  /** A save was stale: move the tab onto the latest publish (`theirs`), merging
      its edits since `base` on top. Merged against the live state, so edits
      made while the failed save was in flight are kept too. */
  | { type: "rebased"; base: SiteContent; theirs: SiteContent; revision: number }
  /** Load an earlier history entry as the working copy; autosave then
      writes it as a new revision. */
  | { type: "history/restore"; content: SiteContent; label: string }
  | { type: "autosave/pause"; paused: boolean };

export type AdminAction = RecordAction | SiteAction | SettingsAction | SessionAction;

const RECORD_PREFIXES = ["artist/", "album/", "draft/", "drawer/"];
const SETTINGS_PREFIXES = ["settings/", "contact/", "social/"];

export const isRecordAction = (action: AdminAction): action is RecordAction =>
  RECORD_PREFIXES.some((prefix) => action.type.startsWith(prefix));

export const isSettingsAction = (action: AdminAction): action is SettingsAction =>
  SETTINGS_PREFIXES.some((prefix) => action.type.startsWith(prefix));
