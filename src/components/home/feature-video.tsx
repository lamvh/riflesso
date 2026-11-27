import { SectionHeading } from "./section-heading";

/**
 * A homepage section that plays one film with sound, at the visitor's choice:
 * nothing autoplays, the browser's own controls handle play, seek, volume and
 * full screen. Edge to edge inside the page gutter, like the Banner section.
 *
 * Only the file's metadata loads up front; `#t=0.001` asks the browser to show
 * the first frame instead of a blank box (iOS Safari otherwise draws nothing).
 */
export function FeatureVideo({ heading, src }: { heading: string; src: string }) {
  return (
    <section className="rfl-reveal pt-[70px]">
      {heading.trim() && <SectionHeading>{heading}</SectionHeading>}
      <div className="px-5">
        <video
          src={`${src}#t=0.001`}
          controls
          playsInline
          preload="metadata"
          aria-label={heading.trim() || "Film"}
          className="block max-h-[85vh] w-full bg-black object-contain"
        />
      </div>
    </section>
  );
}
