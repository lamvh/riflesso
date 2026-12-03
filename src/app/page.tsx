import type { Metadata, Viewport } from "next";
import { Suspense, type CSSProperties } from "react";

import { HeroBanner } from "@/components/home/hero-banner";
import { HomeSection, isFullscreenSection } from "@/components/home/home-section";
import { WorkDeepLink, type DeepLinkWork } from "@/components/home/work-deep-link";
import { WorkDetailProvider } from "@/components/home/work-detail-context";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { splitAroundHero } from "@/lib/content/home-hero-position";
import { buildHomeSections, toHeroSlides } from "@/lib/content/home-page-view";
import { getHomeContent, getSiteSettings } from "@/lib/content/public-site-content";
import { isPartShown } from "@/lib/content/site-visibility";
import { pageMetadata } from "@/lib/seo/share-metadata";
import { StructuredData } from "@/components/structured-data";

/**
 * Display knobs the source design exposes as editable props. They reach the rail
 * cards and the work detail gallery as custom properties so a single value drives
 * every card at once.
 */
const DISPLAY = {
  /** Design range: 236–460px. */
  sliderHeight: 350,
  hoverZoom: true,
  /** Height of the opened gallery frame. Design range: 45–85vh. */
  galleryHeight: 72,
};

const displayVars = {
  "--rfl-rail-height": `${DISPLAY.sliderHeight}px`,
  "--rfl-rail-zoom": DISPLAY.hoverZoom ? "1.04" : "1",
  "--rfl-gallery-height": `${DISPLAY.galleryHeight}vh`,
} as CSSProperties;

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata("home");
}

/** Black browser chrome behind a full-screen film that opens the page. */
const FILM_THEME_COLOR = "#000000";

/**
 * With a full-screen film opening the page, Safari (and Chrome on Android)
 * tint the status bar and toolbar black, so the film reads edge to edge.
 * Otherwise no theme colour: the browser keeps its own. `viewport-fit` comes
 * from the root layout.
 */
export async function generateViewport(): Promise<Viewport> {
  const { filmLeads } = await homeLayout();
  return filmLeads ? { themeColor: FILM_THEME_COLOR } : {};
}

/**
 * The page's content in the order set on the dashboard, and what opens it: the
 * hero banner, a full-screen film, or neither. Reads are cached per request.
 */
async function homeLayout() {
  const [settings, home] = await Promise.all([getSiteSettings(), getHomeContent()]);
  const slides = toHeroSlides(home.slides);
  /* The banner sits where the dashboard put it among the sections (0 = top). */
  const [blocksAbove, blocksBelow] = splitAroundHero(home.blocks, settings.heroPosition);
  const sectionsAbove = buildHomeSections(blocksAbove, home.albums);
  const sectionsBelow = buildHomeSections(blocksBelow, home.albums);
  const sections = [...sectionsAbove, ...sectionsBelow];
  /* Hidden banner, or every slide hidden: the page opens on paper instead. */
  const showHero = isPartShown(settings, "home:hero") && slides.length > 0;
  const heroLeads = showHero && sectionsAbove.length === 0;
  /* The banner runs under the masthead unless the dashboard turned that off. */
  const heroUnderHeader = settings.heroAutoplay.underHeader;
  /* ...or over a full-screen film that opens it. */
  const filmLeads = isFullscreenSection(sectionsAbove[0] ?? (showHero ? undefined : sectionsBelow[0]));
  return { settings, slides, sectionsAbove, sectionsBelow, sections, showHero, heroLeads, heroUnderHeader, filmLeads };
}

/** Hero slides and sections, in the order and state set on the dashboard. */
export default async function HomePage() {
  const { settings, slides, sectionsAbove, sectionsBelow, sections, showHero, heroLeads, heroUnderHeader, filmLeads } =
    await homeLayout();
  /* The masthead floats over what opens the page: a banner run under it, or a full-screen film. */
  const imageryLeads = (heroLeads && heroUnderHeader) || filmLeads;

  return (
    <div
      className="rfl-page flex min-h-svh flex-col overflow-x-hidden"
      style={displayVars}
    >
      <SiteHeader
        overImagery={imageryLeads}
        logoUrl={settings.logoUrl}
        logoAlt={settings.logoAlt}
        showArtists={isPartShown(settings, "page:artists")}
      />

      <WorkDetailProvider>
        <Suspense fallback={null}>
          <WorkDeepLink works={deepLinkWorks(sections)} />
        </Suspense>
        <main>
          {/* With no banner or full-screen film leading the page, clear the 60px fixed masthead. */}
          {!imageryLeads && <div className={heroLeads ? "h-[60px]" : "h-[110px]"} />}

          {sectionsAbove.length > 0 && (
            <section>
              {sectionsAbove.map((section, index) => (
                <HomeSection key={section.key} section={section} opensPage={index === 0} />
              ))}
            </section>
          )}

          {showHero && (
            <HeroBanner
              slides={slides}
              autoplay={settings.heroAutoplay.on}
              seconds={settings.heroAutoplay.seconds}
              leadsPage={heroLeads}
              underHeader={heroUnderHeader}
            />
          )}

          <section>
            {sectionsBelow.map((section, index) => (
              <HomeSection
                key={section.key}
                section={section}
                /* With no hero and nothing above, the first section is what the page opens on. */
                opensPage={!showHero && sectionsAbove.length === 0 && index === 0}
              />
            ))}
          </section>
        </main>
      </WorkDetailProvider>

      <SiteFooter />
      <StructuredData />
    </div>
  );
}

/** Every album a section shows, with the section it opens in, for `/?work=`. */
function deepLinkWorks(sections: ReturnType<typeof buildHomeSections>): DeepLinkWork[] {
  const works = new Map<string, DeepLinkWork>();
  for (const view of sections) {
    /* A rail with no gallery label (New Signs) sends cards to the directory instead. */
    if (view.layout === "rail" && view.category) {
      const section = { heading: view.heading, category: view.category, items: view.items };
      for (const item of view.items) {
        if (item.albumId && !works.has(item.albumId)) works.set(item.albumId, { id: item.albumId, item, section });
      }
    } else if (view.layout === "feature" && view.item.albumId && !works.has(view.item.albumId)) {
      works.set(view.item.albumId, { id: view.item.albumId, item: view.item, section: view.section });
    }
  }
  return [...works.values()];
}

