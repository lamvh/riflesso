import "server-only";

import { withHeroAutoplayDefaults } from "./hero-autoplay";
import { withHeroPositionDefaults } from "./home-hero-position";
import { withPolicyDefaults } from "./site-policy";
import { withSeoDefaults } from "./site-seo";

import type { SupabaseClient } from "@supabase/supabase-js";

import type {
  AdminArtist,
  Album,
  AlbumKind,
  Block,
  CategoryRow,
  Slide,
  Territory,
} from "@/lib/dashboard/admin-types";

import {
  DEFAULT_POSITION,
  type ContactCardRecord,
  type SiteSettings,
} from "./site-content-types";

/*
 * Reads from the relational schema in supabase/migrations, mapped back into
 * the records the dashboard and the public site work with. The same queries
 * serve both: the service role sees drafts, the anon key sees what RLS lets
 * through (published rows only).
 */

/** Supabase caps a response at 1000 rows by default; read in pages of that. */
const PAGE_SIZE = 1000;

type ReadError = { code?: string; message: string };
type PageResult<T> = { data: T[] | null; error: ReadError | null };

/**
 * The request never got an answer from the database: the host does not
 * resolve, refused the connection or timed out. This is what a paused (or
 * deleted) Supabase project looks like. Every PostgREST answer carries an
 * error code, and supabase-js reports transport failures with an empty one.
 */
export class DatabaseUnreachableError extends Error {
  constructor(detail: string) {
    super(`Supabase is unreachable: ${detail}`);
    this.name = "DatabaseUnreachableError";
  }
}

function readFailed(error: ReadError): Error {
  if (!error.code) return new DatabaseUnreachableError(error.message);
  return new Error(`Supabase read failed: ${error.message}`);
}

async function selectAll<T>(
  page: (from: number, to: number) => PromiseLike<unknown>,
): Promise<T[]> {
  const rows: T[] = [];
  for (let from = 0; ; from += PAGE_SIZE) {
    const { data, error } = (await page(from, from + PAGE_SIZE - 1)) as PageResult<T>;
    if (error) throw readFailed(error);
    rows.push(...(data ?? []));
    if (!data || data.length < PAGE_SIZE) return rows;
  }
}

type AssetRef = { url: string; media_type?: "image" | "video" } | null;
const urlOf = (asset: AssetRef) => asset?.url ?? "";
const bySortOrder = (a: { sort_order: number }, b: { sort_order: number }) =>
  a.sort_order - b.sort_order;

/**
 * The tables do not exist yet: Supabase is configured but the migration has
 * not been run. The site keeps serving its built-in content rather than
 * failing every page.
 */
function isMissingSchema(error: ReadError) {
  if (error.code !== "PGRST205" && error.code !== "42P01") return false;
  console.warn(
    `Supabase tables missing (${error.message}) — run supabase/migrations. Serving built-in content.`,
  );
  return true;
}

/** Null until the first publish has written the settings row. */
export async function queryRevision(client: SupabaseClient): Promise<number | null> {
  const { data, error } = await client
    .from("site_settings")
    .select("revision")
    .eq("id", 1)
    .maybeSingle();
  if (error) {
    if (isMissingSchema(error)) return null;
    throw readFailed(error);
  }
  return data ? Number(data.revision) : null;
}

type SettingsRow = {
  revision: number;
  brand_name: string;
  logo_alt: string;
  meta_title: string;
  meta_description: string;
  copyright: string;
  /** Absent until the visibility migration has run. */
  hidden_parts?: string[] | null;
  /** Absent until the SEO migration has run. */
  seo?: unknown;
  /** Absent until the hero autoplay migration has run. */
  hero_autoplay?: unknown;
  /** Absent until the hero position migration has run. */
  hero_position?: unknown;
  /** Absent until the policy migration has run. */
  policy?: unknown;
  logo: AssetRef;
};

/*
 * Tables that gained visibility flags are read with `*`, so the site keeps
 * working on a database where that migration has not run yet: the column is
 * simply missing and everything reads as shown.
 */

export async function querySettings(
  client: SupabaseClient,
): Promise<{ settings: SiteSettings; revision: number } | null> {
  const row = await client
    .from("site_settings")
    .select("*, logo:media_assets(url)")
    .eq("id", 1)
    .maybeSingle();
  if (row.error) {
    if (isMissingSchema(row.error)) return null;
    throw readFailed(row.error);
  }
  const settings = row.data as SettingsRow | null;
  if (!settings) return null;

  const [links, paragraphs] = await Promise.all([
    selectAll<{ label: string; url: string; is_visible?: boolean }>((from, to) =>
      client.from("social_links").select("*").order("sort_order").range(from, to),
    ),
    selectAll<{ body: string }>((from, to) =>
      client
        .from("page_paragraphs")
        .select("body")
        .eq("page_slug", "about")
        .order("sort_order")
        .range(from, to),
    ),
  ]);

  return {
    revision: Number(settings.revision),
    settings: {
      brandName: settings.brand_name,
      logoUrl: urlOf(settings.logo),
      logoAlt: settings.logo_alt,
      metaTitle: settings.meta_title,
      metaDescription: settings.meta_description,
      aboutParagraphs: paragraphs.map((paragraph) => paragraph.body),
      socialLinks: links.map((link) => ({
        label: link.label,
        href: link.url,
        hidden: link.is_visible === false,
      })),
      copyright: settings.copyright,
      hiddenParts: settings.hidden_parts ?? [],
      seo: withSeoDefaults(settings.seo),
      heroAutoplay: withHeroAutoplayDefaults(settings.hero_autoplay),
      heroPosition: withHeroPositionDefaults(settings.hero_position),
      policy: withPolicyDefaults(settings.policy),
    },
  };
}

export async function queryContactCards(client: SupabaseClient): Promise<ContactCardRecord[]> {
  const rows = await selectAll<{
    id: string;
    heading: string;
    address_lines: string[];
    phone: string;
    /* Absent until the WhatsApp migration runs. */
    whatsapp?: string | null;
    lead: string;
    email: string;
    link_label: string;
    link_url: string;
    contact_only: boolean;
    is_visible?: boolean;
  }>((from, to) =>
    client
      .from("contact_cards")
      .select("*")
      .order("sort_order")
      .order("id")
      .range(from, to),
  );
  return rows.map((row) => ({
    id: row.id,
    heading: row.heading,
    address: row.address_lines,
    tel: row.phone,
    whatsapp: row.whatsapp ?? "",
    lead: row.lead,
    email: row.email,
    linkLabel: row.link_label,
    linkHref: row.link_url,
    contactOnly: row.contact_only,
    hidden: row.is_visible === false,
  }));
}

export async function queryCategories(client: SupabaseClient): Promise<CategoryRow[]> {
  const rows = await selectAll<{ id: string; name: string; is_visible: boolean }>(
    (from, to) =>
      client
        .from("categories")
        .select("id, name, is_visible")
        .order("sort_order")
        .order("id")
        .range(from, to),
  );
  return rows.map((row) => ({ id: row.id, name: row.name, visible: row.is_visible }));
}

export async function queryArtists(client: SupabaseClient): Promise<AdminArtist[]> {
  const rows = await selectAll<{
    id: string;
    name: string;
    territory_code: Territory;
    portrait_position: string;
    bio: string;
    is_published: boolean;
    portrait: AssetRef;
    artist_categories: { category_id: string; sort_order: number }[];
  }>((from, to) =>
    client
      .from("artists")
      .select(
        "id, name, territory_code, portrait_position, bio, is_published, portrait:media_assets(url), artist_categories(category_id, sort_order)",
      )
      .order("sort_order")
      .order("id")
      .range(from, to),
  );
  return rows.map((row) => ({
    id: row.id,
    name: row.name,
    categoryIds: [...row.artist_categories].sort(bySortOrder).map((link) => link.category_id),
    territory: row.territory_code,
    image: urlOf(row.portrait),
    pos: row.portrait_position,
    live: row.is_published,
    bio: row.bio,
  }));
}

export async function queryAlbums(
  client: SupabaseClient,
  { homeOnly = false }: { homeOnly?: boolean } = {},
): Promise<Album[]> {
  const rows = await selectAll<{
    id: string;
    title: string;
    kind: AlbumKind;
    is_published: boolean;
    show_on_home: boolean;
    album_media: { sort_order: number; object_position: string; asset: AssetRef }[];
    album_credits: { sort_order: number; name: string; role: string }[];
  }>((from, to) => {
    let query = client
      .from("albums")
      .select(
        "id, title, kind, is_published, show_on_home, album_media(sort_order, object_position, asset:media_assets(url, media_type)), album_credits(sort_order, name, role)",
      );
    if (homeOnly) query = query.eq("show_on_home", true);
    return query.order("sort_order").order("id").range(from, to);
  });

  return rows.map((row) => {
    const media = [...row.album_media].sort(bySortOrder);
    const cover = media[0];
    return {
      id: row.id,
      title: row.title,
      kind: row.kind,
      frames: media.map((frame) => urlOf(frame.asset)),
      cover: urlOf(cover?.asset ?? null),
      pos: cover?.object_position ?? DEFAULT_POSITION,
      video: cover?.asset?.media_type === "video",
      live: row.is_published,
      home: row.show_on_home,
      credits: [...row.album_credits]
        .sort(bySortOrder)
        .map((credit) => ({ name: credit.name, role: credit.role })),
    };
  });
}

export async function queryHeroSlides(client: SupabaseClient): Promise<Slide[]> {
  const rows = await selectAll<{
    id: string;
    publication: string;
    credit_line: string;
    object_position: string;
    /* Absent until the screen-crops migration runs. */
    object_position_tablet?: string | null;
    object_position_mobile?: string | null;
    /* Absent until the thumbnail-crop migration runs. */
    object_position_thumb?: string | null;
    caption_color: string;
    is_visible?: boolean;
    image: AssetRef;
  }>((from, to) =>
    client
      .from("hero_slides")
      .select("*, image:media_assets(url)")
      .order("sort_order")
      .order("id")
      .range(from, to),
  );
  return rows.map((row) => ({
    id: row.id,
    pub: row.publication,
    credit: row.credit_line,
    src: urlOf(row.image),
    pos: row.object_position,
    posTablet: row.object_position_tablet ?? "",
    posMobile: row.object_position_mobile ?? "",
    posThumb: row.object_position_thumb ?? "",
    ink: row.caption_color,
    hidden: row.is_visible === false,
  }));
}

export async function queryHomeSections(client: SupabaseClient): Promise<Block[]> {
  const rows = await selectAll<{
    id: string;
    label: string;
    layout: Block["kind"];
    source_kind: AlbumKind;
    is_visible: boolean;
    album_id: string | null;
    /* Absent until the video-poster migration runs. */
    poster_asset_id?: string | null;
    /* Absent until the video display-options migration runs. */
    poster_position?: string | null;
    autoplay?: boolean | null;
    /* Absent until the full-screen video migration runs. */
    fullscreen?: boolean | null;
    /* Absent until the scroll-past migration runs. */
    scroll_past?: boolean | null;
    image: AssetRef;
  }>((from, to) =>
    client
      .from("home_sections")
      /* `*` so the poster column is read once it exists; `!asset_id` names the
         relation, since home_sections then points at media_assets twice. */
      .select("*, image:media_assets!asset_id(url)")
      .order("sort_order")
      .order("id")
      .range(from, to),
  );
  const posters = await queryAssetUrls(
    client,
    rows.map((row) => row.poster_asset_id).filter((id): id is string => Boolean(id)),
  );
  return rows.map((row) => ({
    id: row.id,
    label: row.label,
    kind: row.layout,
    source: row.source_kind,
    on: row.is_visible,
    albumId: row.album_id,
    image: urlOf(row.image),
    poster: (row.poster_asset_id && posters.get(row.poster_asset_id)) || "",
    posterPos: row.poster_position ?? "",
    autoplay: row.autoplay === true,
    fullscreen: row.fullscreen === true,
    scrollPast: row.scroll_past === true,
  }));
}

/** URL of each media asset id, for references read without an embed. */
async function queryAssetUrls(client: SupabaseClient, ids: string[]): Promise<Map<string, string>> {
  if (ids.length === 0) return new Map();
  const { data, error } = await client.from("media_assets").select("id, url").in("id", [...new Set(ids)]);
  if (error) throw readFailed(error);
  return new Map((data ?? []).map((asset: { id: string; url: string }) => [asset.id, asset.url]));
}
