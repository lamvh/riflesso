"use client";

import { withHeroAutoplayDefaults } from "@/lib/content/hero-autoplay";

import { useAdmin } from "../admin-store";
import { HomepageOutline } from "../homepage-outline";
import { SectionList } from "../section-list";
import { useHeroBannerVisibility } from "../use-hero-banner-visibility";
import { buttonClass } from "../ui/controls";
import { Panel } from "../ui/panel";

export function HomepageScreen() {
  const { state, dispatch } = useAdmin();
  const { shown: heroShown, toggle: toggleHero } = useHeroBannerVisibility();
  const visibleSlides = state.slides.filter((slide) => !slide.hidden && slide.src);

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-[16px] xl:grid-cols-[minmax(0,1fr)_280px]">
      <div className="flex min-w-0 flex-col gap-[16px]">
        <SectionList
          blocks={state.blocks}
          albums={state.albums}
          heroPosition={state.settings.heroPosition}
          heroShown={heroShown}
          heroSlideCount={visibleSlides.length}
          heroThumb={visibleSlides[0] && { src: visibleSlides[0].src, pos: visibleSlides[0].pos }}
          onToggleHero={toggleHero}
          dispatch={dispatch}
        />
      </div>

      {/* A live miniature of the page: it follows every edit as it is made. */}
      <aside className="xl:sticky xl:top-[104px]">
        <Panel
          title="Page outline"
          description="Live, as visitors see it"
          action={
            <a href="/" target="_blank" rel="noreferrer" className={buttonClass("ghost", "sm")}>
              Open
            </a>
          }
          bodyClassName="bg-hover p-[12px] xl:max-h-[calc(100svh-180px)] xl:overflow-y-auto"
        >
          <HomepageOutline
            blocks={state.blocks}
            albums={state.albums}
            slides={state.slides}
            heroShown={heroShown}
            heroPosition={state.settings.heroPosition}
            heroUnderHeader={withHeroAutoplayDefaults(state.settings.heroAutoplay).underHeader}
          />
        </Panel>
      </aside>
    </div>
  );
}
