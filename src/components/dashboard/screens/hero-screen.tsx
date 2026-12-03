"use client";

import { withHeroAutoplayDefaults } from "@/lib/content/hero-autoplay";

import { useAdmin } from "../admin-store";
import { HeroEditor } from "../hero-editor";
import { useHeroBannerVisibility } from "../use-hero-banner-visibility";

/**
 * Site → Hero banner: the rotating slides, their crops and autoplay. Where the
 * banner sits on the page is set among the sections, on Homepage.
 */
export function HeroScreen() {
  const { state, dispatch } = useAdmin();
  const banner = useHeroBannerVisibility();
  const current = Math.min(state.slide, Math.max(0, state.slides.length - 1));

  return (
    <HeroEditor
      slides={state.slides}
      current={current}
      bannerShown={banner.shown}
      onToggleBanner={banner.toggle}
      autoplay={withHeroAutoplayDefaults(state.settings.heroAutoplay)}
      onAutoplayChange={(heroAutoplay) => dispatch({ type: "settings/set", patch: { heroAutoplay } })}
      dispatch={dispatch}
    />
  );
}
