import {
  ALBUM_KINDS,
  BLOCK_KINDS,
  TERRITORIES,
} from "@/lib/dashboard/admin-types";
import { isPublishableSrc, isVideoSrc } from "@/lib/media-src";
import { youtubeVideoId } from "@/lib/youtube-video";

import { SEO_PAGES, withSeoDefaults } from "./site-seo";
import { HIDEABLE_PARTS } from "./site-visibility";

/*
 * The publish action receives whatever a POST sends, so the document is
 * checked here before it reaches the database. Constraints in the schema are
 * the backstop; these checks exist to turn the likely mistakes into a sentence
 * an editor can act on.
 */

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const HIDEABLE_KEYS = new Set<string>(HIDEABLE_PARTS.map((part) => part.key));
const LIST_KEYS = ["contacts", "artists", "albums", "cats", "slides", "blocks"] as const;

type Row = Record<string, unknown>;

const isRow = (value: unknown): value is Row =>
  typeof value === "object" && value !== null && !Array.isArray(value);
const text = (value: unknown) => (typeof value === "string" ? value.trim() : "");
/** An object-position as the focus pickers write it, or nothing. */
const FOCUS = /^(?:\d{1,3}% \d{1,3}%)?$/;
const isStringList = (value: unknown) =>
  Array.isArray(value) && value.every((entry) => typeof entry === "string");
const oneOf = (list: readonly string[], value: unknown) =>
  typeof value === "string" && list.includes(value);

const BLOB_MESSAGE =
  "An uploaded file is only a local preview — storage isn't connected yet, so paste an image URL before publishing.";

function checkIds(rows: Row[], label: string): string | null {
  const ids = rows.map((row) => row.id);
  if (!ids.every((id) => typeof id === "string" && UUID.test(id))) {
    return `Every ${label} needs a valid id — reload the dashboard`;
  }
  return new Set(ids).size === ids.length ? null : `Two ${label}s share an id`;
}

export function findPublishProblem(input: unknown): string | null {
  if (!isRow(input) || !isRow(input.settings)) return "Malformed content";
  for (const key of LIST_KEYS) {
    const list = input[key];
    if (!Array.isArray(list) || !list.every(isRow)) return `Malformed ${key}`;
  }
  if (JSON.stringify(input).includes('"blob:')) return BLOB_MESSAGE;

  const settings = input.settings;
  if (!text(settings.brandName)) return "Brand name is required";
  if (!text(settings.metaTitle)) return "Site title is required";
  if (!isStringList(settings.aboutParagraphs)) return "Malformed About copy";
  if (!Array.isArray(settings.socialLinks) || !settings.socialLinks.every(isRow)) {
    return "Malformed social links";
  }
  /* Missing is fine (a draft from before the flag); anything else must be known keys. */
  if (
    settings.hiddenParts !== undefined &&
    !(isStringList(settings.hiddenParts) &&
      (settings.hiddenParts as string[]).every((key) => HIDEABLE_KEYS.has(key)))
  ) {
    return "Malformed hidden pages";
  }
  /* Missing is fine (a draft from before the policy page). */
  if (settings.policy !== undefined && !isRow(settings.policy)) return "Malformed policy page";
  const seoProblem = findSeoProblem(settings.seo);
  if (seoProblem) return seoProblem;

  const [contacts, artists, albums, cats, slides, blocks] = LIST_KEYS.map(
    (key) => input[key] as Row[],
  );

  const idProblem =
    checkIds(contacts, "contact card") ??
    checkIds(artists, "artist") ??
    checkIds(albums, "album") ??
    checkIds(cats, "category") ??
    checkIds(slides, "hero slide") ??
    checkIds(blocks, "section");
  if (idProblem) return idProblem;

  if (contacts.some((card) => !text(card.heading) || !isStringList(card.address))) {
    return "Every contact card needs a heading";
  }

  const names = cats.map((cat) => text(cat.name));
  if (names.some((name) => !name)) return "Every category needs a name";
  if (new Set(names).size !== names.length) return "Category names must be unique";

  for (const artist of artists) {
    if (!text(artist.name)) return "Every artist needs a name";
    if (!oneOf(TERRITORIES, artist.territory)) return `${text(artist.name)}: unknown territory`;
    if (!isStringList(artist.categoryIds)) return `${text(artist.name)}: malformed categories`;
  }

  for (const album of albums) {
    if (typeof album.title !== "string") return "An album title is malformed";
    if (!oneOf(ALBUM_KINDS, album.kind)) return `${text(album.title) || "Untitled album"}: unknown album type`;
    if (!isStringList(album.frames)) return `${text(album.title) || "Untitled album"}: malformed images`;
    if (!Array.isArray(album.credits) || !album.credits.every(isRow)) {
      return `${text(album.title) || "Untitled album"}: malformed credits`;
    }
  }

  /* Publication is optional: an empty one leaves the caption to the credits. */
  if (slides.some((slide) => typeof slide.pub !== "string")) return "A hero slide publication is malformed";

  for (const block of blocks) {
    if (!oneOf(BLOCK_KINDS, block.kind) || !oneOf(ALBUM_KINDS, block.source)) {
      return `${text(block.label)}: unknown section layout`;
    }
    if (block.albumId !== null && !(typeof block.albumId === "string" && UUID.test(block.albumId))) {
      return `${text(block.label)}: malformed album reference`;
    }
    const video = block.kind === "Video" ? text(block.image) : "";
    if (video && !isVideoSrc(video) && !youtubeVideoId(video)) {
      return `${text(block.label) || "Video section"}: needs an mp4 / webm file or a YouTube link`;
    }
  }

  /* A poster focus becomes a CSS object-position: "x% y%" only, or empty. */
  const badFocus = blocks.find(
    (block) => block.posterPos !== undefined && !(typeof block.posterPos === "string" && FOCUS.test(block.posterPos.trim())),
  );
  if (badFocus) return `${text(badFocus.label) || "Video section"}: malformed poster focus`;
  const badAutoplay = blocks.find((block) => block.autoplay !== undefined && typeof block.autoplay !== "boolean");
  if (badAutoplay) return `${text(badAutoplay.label) || "Video section"}: malformed autoplay setting`;
  const badFullscreen = blocks.find((block) => block.fullscreen !== undefined && typeof block.fullscreen !== "boolean");
  if (badFullscreen) return `${text(badFullscreen.label) || "Video section"}: malformed full-screen setting`;
  const badScrollPast = blocks.find((block) => block.scrollPast !== undefined && typeof block.scrollPast !== "boolean");
  if (badScrollPast) return `${text(badScrollPast.label) || "Video section"}: malformed scroll setting`;

  const seo = withSeoDefaults(settings.seo);
  const sources = [
    settings.logoUrl,
    seo.shareImage,
    ...SEO_PAGES.map(({ key }) => seo.pages[key].image),
    ...artists.map((artist) => artist.image),
    ...albums.flatMap((album) => album.frames as string[]),
    ...slides.map((slide) => slide.src),
    ...blocks.map((block) => block.image),
    ...blocks.map((block) => block.poster),
  ];
  const unusable = sources.find((src) => text(src) && !isPublishableSrc(text(src)));
  if (unusable) return `Not a usable image address: "${text(unusable)}" — use /assets/… or https://…`;

  return null;
}

/**
 * SEO values end up inside meta tags, so they are kept to sane lengths and
 * shapes here. Missing is fine (content from before the SEO settings).
 */
function findSeoProblem(input: unknown): string | null {
  if (input === undefined) return null;
  if (!isRow(input)) return "Malformed SEO settings";
  const seo = withSeoDefaults(input);
  for (const { key, label } of SEO_PAGES) {
    const page = seo.pages[key];
    if (page.title.length > 200) return `SEO ${label}: the title is too long`;
    if (page.description.length > 500) return `SEO ${label}: the description is too long`;
  }
  if (seo.keywords.length > 500) return "SEO: too many keywords";
  if (seo.facebookAppId.trim() && !/^\d{5,20}$/.test(seo.facebookAppId.trim())) {
    return "SEO: the Facebook app id is digits only";
  }
  for (const [name, value] of [
    ["Google", seo.googleVerification],
    ["Bing", seo.bingVerification],
  ] as const) {
    if (value.trim() && !/^[A-Za-z0-9_\-:.=+/]{4,200}$/.test(value.trim())) {
      return `SEO: paste only the content="…" value of the ${name} verification tag`;
    }
  }
  return null;
}

