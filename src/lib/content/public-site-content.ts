import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import { unstable_cache } from "next/cache";
import { cache } from "react";

import { readContentPreview } from "@/lib/preview/read-content-preview";
import { publicReadClient } from "@/lib/supabase/supabase-clients";

import {
  queryAlbums,
  queryArtists,
  queryCategories,
  queryContactCards,
  queryHeroSlides,
  queryHomeSections,
  queryRevision,
  querySettings,
} from "./site-content-queries";
import { seedSiteContent } from "./site-content-seed";
import { withHeroAutoplayDefaults } from "./hero-autoplay";
import { withHeroPositionDefaults } from "./home-hero-position";
import { withPolicyDefaults } from "./site-policy";
import { withSeoDefaults } from "./site-seo";
import { shownOnly } from "./site-visibility";
import { SITE_CONTENT_TAG, type ContactCardRecord, type SiteContent, type SiteSettings } from "./site-content-types";

/*
 * Public reads, scoped per page so the directory never loads albums and the
 * contact page never loads artists. Each is cached across requests under one
 * tag that publishing expires, and deduplicated within a render by React.
 *
 * Until Supabase is configured and something has been published, every read
 * returns the repo's built-in content.
 */
function publicQuery<T>(
  key: string,
  fromDatabase: (client: SupabaseClient) => Promise<T>,
  fromSeed: (seed: SiteContent) => T,
) {
  const cached = unstable_cache(
    async (): Promise<T> => {
      const client = publicReadClient();
      if (!client || (await queryRevision(client)) === null) {
        return fromSeed(seedSiteContent());
      }
      return fromDatabase(client);
    },
    ["site-content", key],
    { tags: [SITE_CONTENT_TAG] },
  );

  /* A failed read (paused project, missing schema, network) never takes a
     public page down: it renders the built-in content. The fallback sits
     outside the cache so it is not stored — the next request tries again. */
  return cache(async (): Promise<T> => {
    /* An editor previewing unsaved dashboard edits sees those instead. The
       projection is the same one the built-in content goes through. */
    const preview = await readContentPreview();
    if (preview) return fromSeed(preview);
    try {
      return await cached();
    } catch (error) {
      console.warn(
        `Public read "${key}" failed, showing built-in content: ${error instanceof Error ? error.message : error}`,
      );
      return fromSeed(seedSiteContent());
    }
  });
}

/*
 * Hidden rows are dropped here, once, so no public page can render them. The
 * dashboard reads through its own loader and still sees everything.
 */

const visibleSettings = (settings: SiteSettings): SiteSettings => ({
  ...settings,
  socialLinks: shownOnly(settings.socialLinks),
  /* Cached reads can outlive a deploy that added fields; fill them in here. */
  hiddenParts: settings.hiddenParts ?? [],
  seo: withSeoDefaults(settings.seo),
  heroAutoplay: withHeroAutoplayDefaults(settings.heroAutoplay),
  heroPosition: withHeroPositionDefaults(settings.heroPosition),
  policy: withPolicyDefaults(settings.policy),
});

const cachedSiteSettings = publicQuery(
  "settings",
  async (client) =>
    visibleSettings((await querySettings(client))?.settings ?? seedSiteContent().settings),
  (seed) => visibleSettings(seed.settings),
);

/* Normalised outside the cache too: an entry stored by an older build lacks
   newer fields, and the cache outlives deploys. */
export const getSiteSettings = cache(async (): Promise<SiteSettings> => {
  const settings = await cachedSiteSettings();
  return {
    ...settings,
    hiddenParts: settings.hiddenParts ?? [],
    seo: withSeoDefaults(settings.seo),
    heroAutoplay: withHeroAutoplayDefaults(settings.heroAutoplay),
    heroPosition: withHeroPositionDefaults(settings.heroPosition),
    policy: withPolicyDefaults(settings.policy),
  };
});

const cachedContactCards = publicQuery(
  "contacts",
  async (client) => shownOnly(await queryContactCards(client)),
  (seed) => shownOnly(seed.contacts),
);

/* Normalised outside the cache for the same reason as settings: cards cached
   (or held in a preview) before the WhatsApp field existed have none. */
export const getContactCards = cache(async (): Promise<ContactCardRecord[]> =>
  (await cachedContactCards()).map((card) => ({ ...card, whatsapp: card.whatsapp ?? "" })),
);

export const getDirectoryContent = publicQuery(
  "directory",
  async (client) => {
    const [artists, cats] = await Promise.all([queryArtists(client), queryCategories(client)]);
    return { artists, cats };
  },
  (seed) => ({ artists: seed.artists, cats: seed.cats }),
);

export const getHomeContent = publicQuery(
  "home",
  async (client) => {
    const [slides, blocks, albums] = await Promise.all([
      queryHeroSlides(client),
      queryHomeSections(client),
      queryAlbums(client, { homeOnly: true }),
    ]);
    return { slides: shownOnly(slides), blocks, albums };
  },
  (seed) => ({ slides: shownOnly(seed.slides), blocks: seed.blocks, albums: seed.albums }),
);

/** The 404 numeral only needs frame URLs. */
export const getHeroFrames = publicQuery(
  "hero-frames",
  async (client) => shownOnly(await queryHeroSlides(client)).map((slide) => slide.src),
  (seed) => shownOnly(seed.slides).map((slide) => slide.src),
);
