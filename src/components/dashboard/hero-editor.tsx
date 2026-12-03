"use client";

import type { HeroAutoplay } from "@/lib/content/hero-autoplay";
import { plural } from "@/lib/dashboard/admin-changes";
import type { AdminAction } from "@/lib/dashboard/admin-reducer";
import type { Slide } from "@/lib/dashboard/admin-types";

import { HeroAutoplayControl } from "./hero-autoplay-control";
import { HeroCropWorkspace } from "./hero-crop-workspace";
import { HeroSlideStrip } from "./hero-slide-strip";
import { Button, IconButton, Segmented, StatusPill, Switch, buttonClass } from "./ui/controls";
import { FieldLabel, LabelledField, NameInput, ProseInput } from "./ui/fields";
import { ArrowUpIcon } from "./ui/icons";
import { MediaLibraryButton } from "./ui/media-library-picker";
import { Panel } from "./ui/panel";
import { UploadButton } from "./ui/upload-button";

const INKS: { value: string; label: string }[] = [
  { value: "#fff", label: "Light" },
  { value: "#000", label: "Dark" },
];

/*
 * Site → Hero banner, top to bottom: auto scroll and the banner switch in the
 * title bar; the slide strip; then the selected slide — one toolbar (show,
 * move, remove), and its crop workspace with the caption and image fields
 * tucked under the previews.
 */
export function HeroEditor({
  slides,
  current,
  bannerShown,
  onToggleBanner,
  autoplay,
  onAutoplayChange,
  dispatch,
}: {
  slides: Slide[];
  /** Auto scroll setting for the banner on the site. */
  autoplay: HeroAutoplay;
  onAutoplayChange: (next: HeroAutoplay) => void;
  /** Whether the whole banner shows; switched off it keeps every slide. */
  bannerShown: boolean;
  onToggleBanner: () => void;
  /** Index of the slide being edited, already clamped to the list. */
  current: number;
  dispatch: (action: AdminAction) => void;
}) {
  const slide = slides[current];
  const set = (patch: Partial<Slide>) => dispatch({ type: "slide/set", patch });
  const name = slide?.pub || "untitled";

  const remove = () => {
    if (window.confirm(`Remove the ${name} slide from the banner?`)) {
      dispatch({ type: "slide/remove" });
    }
  };

  return (
    <Panel
      title="Hero banner"
      description={
        bannerShown
          ? `${plural(slides.filter((entry) => !entry.hidden).length, "slide")} rotating at the top of the homepage`
          : "Hidden — the homepage opens on its first section"
      }
      action={
        <div className="flex flex-wrap items-center gap-x-[20px] gap-y-[8px]">
          <HeroAutoplayControl
            value={autoplay}
            disabled={!bannerShown || slides.filter((entry) => !entry.hidden && entry.src).length < 2}
            onChange={onAutoplayChange}
          />
          <span
            className="flex items-center gap-[8px] font-sans text-[13px] font-medium text-body"
            title="The masthead turns transparent over the banner, wherever it sits on the page. Off: it stays on paper above the banner."
          >
            Under header
            <Switch
              on={autoplay.underHeader}
              label="Run the hero banner under the transparent masthead"
              onClick={() => onAutoplayChange({ ...autoplay, underHeader: !autoplay.underHeader })}
            />
          </span>
          <span className="flex items-center gap-[8px] font-sans text-[13px] font-medium text-body">
            Show banner
            <Switch on={bannerShown} label="Show the hero banner" onClick={onToggleBanner} />
          </span>
        </div>
      }
      bodyClassName="flex flex-col gap-[16px] p-[20px]"
    >
      <HeroSlideStrip slides={slides} current={current} dispatch={dispatch} />

      {slide ? (
        <section className="flex flex-col gap-[16px] border-t border-line pt-[14px]">
          <div className="flex flex-wrap items-center gap-x-[12px] gap-y-[8px]">
            <h3 className="flex min-w-0 items-center gap-[8px] font-sans text-[15px] font-bold tracking-[-0.2px]">
              <span className="text-graphite tabular-nums">
                {current + 1}/{slides.length}
              </span>
              <span className="truncate">{slide.pub || "Untitled"}</span>
              {slide.hidden && <StatusPill tone="draft">Hidden</StatusPill>}
            </h3>
            <div className="ml-auto flex items-center gap-[4px]">
              <span className="mr-[8px] flex items-center gap-[8px] font-sans text-[13px] text-graphite">
                Show
                <Switch
                  on={!slide.hidden}
                  label={`Show the ${name} slide in the banner`}
                  onClick={() => set({ hidden: !slide.hidden })}
                />
              </span>
              <IconButton
                label="Move earlier"
                disabled={current === 0}
                onClick={() => dispatch({ type: "slide/move", delta: -1 })}
              >
                <ArrowUpIcon className="-rotate-90" />
              </IconButton>
              <IconButton
                label="Move later"
                disabled={current === slides.length - 1}
                onClick={() => dispatch({ type: "slide/move", delta: 1 })}
              >
                <ArrowUpIcon className="rotate-90" />
              </IconButton>
              <Button size="sm" variant="danger" onClick={remove}>
                Remove
              </Button>
            </div>
          </div>

          {/* The picture with its focus on the left; previews and the slide's fields on the right. */}
          <HeroCropWorkspace
            slide={slide}
            onChange={set}
            aside={
              <div className="grid min-w-0 gap-x-[14px] gap-y-[14px] sm:grid-cols-2">
                <LabelledField label="Publication">
                  <NameInput value={slide.pub} placeholder="e.g. Vogue UK — optional" onChange={(pub) => set({ pub })} />
                </LabelledField>
                <LabelledField label="Credit line">
                  <ProseInput
                    value={slide.credit}
                    placeholder="Name — Role, Name — Role"
                    onChange={(credit) => set({ credit })}
                  />
                </LabelledField>
                <div className="sm:col-span-2">
                  <LabelledField label="Image">
                    <div className="flex flex-wrap items-center gap-[6px]">
                      <div className="min-w-[180px] flex-1">
                        <ProseInput value={slide.src} placeholder="/assets/… or https://…" onChange={(src) => set({ src })} />
                      </div>
                      <UploadButton onUploaded={(src) => set({ src })} className={buttonClass("secondary", "sm")}>
                        Upload
                      </UploadButton>
                      <MediaLibraryButton onPick={(src) => set({ src })} className={buttonClass("ghost", "sm")}>
                        Library
                      </MediaLibraryButton>
                    </div>
                  </LabelledField>
                </div>
                <div className="flex items-center gap-[10px] sm:col-span-2">
                  <FieldLabel>Caption colour</FieldLabel>
                  <Segmented label="Caption colour" options={INKS} value={slide.ink} onChange={(ink) => set({ ink })} />
                </div>
              </div>
            }
          />
        </section>
      ) : (
        <p className="font-sans text-[14px] text-graphite">
          No slides yet. Add one to show a banner at the top of the homepage.
        </p>
      )}
    </Panel>
  );
}
