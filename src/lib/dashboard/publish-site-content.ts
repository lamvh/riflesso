"use server";

import { requireAdminSession } from "@/lib/auth/require-admin-session";

import { revalidatePath, updateTag } from "next/cache";

import { toPublishPayload } from "@/lib/content/site-content-publish-payload";
import {
  SITE_CONTENT_TAG,
  type PublishResult,
  type SiteContent,
} from "@/lib/content/site-content-types";
import { findPublishProblem } from "@/lib/content/site-content-validation";
import { serviceRoleClient } from "@/lib/supabase/supabase-clients";

import { withHeroPositionDefaults } from "@/lib/content/home-hero-position";
import { seoIsUsed, withSeoDefaults } from "@/lib/content/site-seo";

import type { SaveLog } from "./content-history-types";
import { recordSave, snapshotBeforeSave } from "./record-content-revision";

/** History is a convenience: a failure there never blocks or fails a save. */
async function bestEffort(what: string, run: () => Promise<void>) {
  try {
    await run();
  } catch (error) {
    const message = error instanceof Error ? error.message : (error as { message?: string })?.message;
    console.warn(`Edit history: ${what} skipped — ${message ?? error}`);
  }
}

/** Whether anything is switched off with a flag the visibility migration added. */
const usesHideFlags = (content: SiteContent) =>
  (content.settings.hiddenParts ?? []).length > 0 ||
  content.settings.socialLinks.some((link) => link.hidden) ||
  content.contacts.some((card) => card.hidden) ||
  content.slides.some((slide) => slide.hidden);

/**
 * Writes the dashboard's content to Supabase in one transaction, then files
 * it in the edit history with what led to it.
 *
 * Signed-in editors only.
 */
export async function publishSiteContent(
  content: SiteContent,
  expectedRevision: number,
  log: SaveLog = { summary: [], restore: false },
): Promise<PublishResult> {
  await requireAdminSession();
  const problem = findPublishProblem(content);
  if (problem) return { ok: false, error: problem };
  if (!Number.isInteger(expectedRevision) || expectedRevision < 0) {
    return { ok: false, error: "Malformed revision — reload the dashboard" };
  }

  const client = serviceRoleClient();
  if (!client) {
    return {
      ok: false,
      error: "Supabase is not configured — set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY",
    };
  }

  /* Before the SEO migration the publish function drops the SEO settings. */
  if (seoIsUsed(withSeoDefaults(content.settings.seo))) {
    const probe = await client.from("site_settings").select("seo").limit(1);
    if (probe.error) {
      return {
        ok: false,
        error:
          "SEO settings need the database migration 20261113030000_add_seo_settings.sql — back up, run it, then save again",
      };
    }
  }

  /* Before the visibility migration, the publish function ignores the hide
     flags: the site would keep showing what the editor switched off. Refuse
     rather than publish something that silently differs from the dashboard. */
  if (usesHideFlags(content)) {
    const probe = await client.from("hero_slides").select("is_visible").limit(1);
    if (probe.error) {
      return {
        ok: false,
        error:
          "Hiding needs the database migration 20261113003000_add_visibility_flags.sql — back up, run it, then publish again",
      };
    }
  }

  /* Before the poster migration the publish function drops Video posters. */
  if (content.blocks.some((block) => block.poster?.trim())) {
    const probe = await client.from("home_sections").select("poster_asset_id").limit(1);
    if (probe.error) {
      return {
        ok: false,
        error:
          "Video posters need the database migration 20261127000000_add_home_video_poster.sql — back up, run it, then publish again",
      };
    }
  }

  /* Before the display-options migration the publish function drops poster focus and autoplay. */
  if (content.blocks.some((block) => block.posterPos?.trim() || block.autoplay)) {
    const probe = await client.from("home_sections").select("poster_position, autoplay").limit(1);
    if (probe.error) {
      /* Name the cause: a column that is really missing, or one the API has not
         picked up yet because its schema cache was not reloaded after the migration. */
      const stale = /schema cache/i.test(probe.error.message);
      return {
        ok: false,
        error: stale
          ? `The database has the video columns but its API has not reloaded them yet (${probe.error.message}). In the Supabase SQL editor run: notify pgrst, 'reload schema'; then publish again`
          : `Poster focus and video autoplay need the database migration 20261201000000_add_home_video_display_options.sql — back up, run it, then publish again (${probe.error.message})`,
      };
    }
  }

  /* Before the full-screen migration the publish function drops the option: the film would shrink back into a section. */
  if (content.blocks.some((block) => block.fullscreen)) {
    const probe = await client.from("home_sections").select("fullscreen").limit(1);
    if (probe.error) {
      return {
        ok: false,
        error: `Full-screen video needs the database migration 20261203010000_add_home_video_fullscreen.sql — back up, run it, then publish again (${probe.error.message})`,
      };
    }
  }

  /* Before the scroll-past migration the publish function drops the option. */
  if (content.blocks.some((block) => block.fullscreen && block.scrollPast)) {
    const probe = await client.from("home_sections").select("scroll_past").limit(1);
    if (probe.error) {
      return {
        ok: false,
        error: `Scrolling past the film in one go needs the database migration 20261203020000_add_home_video_scroll_past.sql — back up, run it, then publish again (${probe.error.message})`,
      };
    }
  }

  /* Before the hero position migration the publish function drops it: the banner would snap back to the top. */
  if (withHeroPositionDefaults(content.settings.heroPosition) > 0) {
    const probe = await client.from("site_settings").select("hero_position").limit(1);
    if (probe.error) {
      return {
        ok: false,
        error: `Moving the hero banner needs the database migration 20261203000000_add_home_hero_position.sql — back up, run it, then publish again (${probe.error.message})`,
      };
    }
  }

  await bestEffort("snapshot",() => snapshotBeforeSave(client, expectedRevision));

  const { data, error } = await client.rpc("publish_site_content", {
    p_content: toPublishPayload(content),
    p_expected_revision: expectedRevision,
  });

  if (error) {
    if (error.message.startsWith("stale_revision")) {
      return {
        ok: false,
        stale: true,
        error: "Someone published in the meantime — reload the dashboard to pick up their changes",
      };
    }
    if (error.message.includes("home_sections_layout_check")) {
      return {
        ok: false,
        error:
          "Video sections need the database migration 20261123000000_add_home_video_section.sql — back up, run it, then publish again",
      };
    }
    return { ok: false, error: `Publish failed: ${error.message}` };
  }

  /* Expire cached reads, then every prerendered page: the logo and footer
     sit on all of them. */
  updateTag(SITE_CONTENT_TAG);
  revalidatePath("/", "layout");

  const revision = Number(data);
  const summary = Array.isArray(log.summary)
    ? log.summary.filter((line): line is string => typeof line === "string").map((line) => line.slice(0, 200))
    : [];
  await bestEffort("record", () =>
    recordSave(client, {
      content,
      revision,
      previousRevision: expectedRevision,
      log: { summary, restore: Boolean(log.restore) },
    }),
  );
  return { ok: true, revision };
}
