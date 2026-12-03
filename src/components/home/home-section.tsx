import { FeatureAnniversary, FeatureEditorial } from "@/components/home/feature-blocks";
import { FeatureAmbientVideo } from "@/components/home/feature-ambient-video";
import { FeatureAmbientYoutube } from "@/components/home/feature-ambient-youtube";
import { FeatureVideo } from "@/components/home/feature-video";
import { FeatureYoutubeVideo } from "@/components/home/feature-youtube-video";
import { MediaRail } from "@/components/home/media-rail";
import type { HomeSectionView } from "@/lib/content/home-page-view";

/** A full-screen film: it can open the page with the masthead floating over it, like the hero. */
export const isFullscreenSection = (section: HomeSectionView | undefined) =>
  (section?.layout === "video" || section?.layout === "youtube") && section.fullscreen;

/**
 * One homepage section, by the layout set on the dashboard. `opensPage` marks
 * the section the page opens on (nothing above it), whose first cards load
 * eagerly.
 */
export function HomeSection({ section, opensPage = false }: { section: HomeSectionView; opensPage?: boolean }) {
  switch (section.layout) {
    case "rail":
      /* No category: New Signs cards go to the directory, not a gallery. */
      return (
        <MediaRail
          heading={section.heading}
          items={section.items}
          category={section.category}
          eagerCount={opensPage ? 4 : 0}
        />
      );
    case "feature":
      return <FeatureEditorial heading={section.heading} item={section.item} section={section.section} />;
    case "banner":
      return <FeatureAnniversary heading={section.heading} src={section.src} />;
    case "video":
      /* Autoplay: the bare film, edge to edge. Otherwise a press-to-play player. */
      return section.autoplay ? (
        <FeatureAmbientVideo
          heading={section.heading}
          src={section.src}
          poster={section.poster}
          posterPos={section.posterPos}
          fullscreen={section.fullscreen}
          scrollPast={section.scrollPast && opensPage}
        />
      ) : (
        <FeatureVideo heading={section.heading} src={section.src} poster={section.poster} posterPos={section.posterPos} />
      );
    case "youtube":
      return section.autoplay ? (
        <FeatureAmbientYoutube
          heading={section.heading}
          videoId={section.videoId}
          startSeconds={section.startSeconds}
          poster={section.poster}
          posterPos={section.posterPos}
          fullscreen={section.fullscreen}
          scrollPast={section.scrollPast && opensPage}
        />
      ) : (
        <FeatureYoutubeVideo
          heading={section.heading}
          videoId={section.videoId}
          startSeconds={section.startSeconds}
          poster={section.poster}
          posterPos={section.posterPos}
        />
      );
  }
}
