import { clampHeroPosition, moveInHomeOrder } from "@/lib/content/home-hero-position";
import { pickSiteContent } from "@/lib/content/site-content-types";
import { withVisibilityDefaults } from "@/lib/content/site-visibility";

import { isRecordAction, isSettingsAction, type AdminAction } from "./admin-actions";
import { dropAt, moveItem, note, patchAt, swap } from "./admin-helpers";
import { recordReducer } from "./admin-record-reducer";
import { settingsReducer } from "./admin-settings-reducer";
import { newId, serializeContent, type AdminState } from "./admin-state";
import { replaceMediaReferences } from "./media-replace";
import { rebaseSiteContent } from "./rebase-site-content";
import type { Block, CategoryRow } from "./admin-types";

export type { AdminAction } from "./admin-actions";

/** The name a new section starts with, until the editor types its own. */
const NEW_SECTION_LABEL: Record<Block["kind"], string> = {
  "Scroll row": "New row",
  "Full-bleed": "New feature",
  Banner: "New banner",
  Video: "Film",
};

/**
 * Records and site settings are edited in their own reducers; everything left
 * here is how the site is arranged — the directory's disciplines, the banner,
 * the sections — plus the session's own furniture.
 */
export function adminReducer(state: AdminState, action: AdminAction): AdminState {
  if (isRecordAction(action)) return recordReducer(state, action);
  if (isSettingsAction(action)) return settingsReducer(state, action);

  switch (action.type) {
    case "cat/setNew":
      return { ...state, newCat: action.name };

    case "cat/add": {
      const name = state.newCat.trim();
      if (!name) {
        return { ...state, toast: "Type a category name first", toastTone: "error" };
      }
      const cats: CategoryRow[] = [...state.cats, { id: newId(), name, visible: true }];
      return note({ ...state, cats, newCat: "" }, `Added ${name}`);
    }

    case "cat/rename":
      return {
        ...state,
        cats: patchAt(state.cats, action.index, { name: action.name }),
      };

    case "cat/toggle": {
      const cat = state.cats[action.index];
      const cats = patchAt(state.cats, action.index, { visible: !cat.visible });
      return note(
        { ...state, cats },
        cat.visible
          ? `${cat.name} hidden from the directory`
          : `${cat.name} shown in the directory`,
      );
    }

    case "cat/move":
      return { ...state, cats: swap(state.cats, action.index, action.delta) };

    case "cat/remove": {
      const removed = state.cats[action.index];
      /* The link table cascades in the database; mirror that here. */
      const artists = state.artists.map((artist) =>
        artist.categoryIds.includes(removed.id)
          ? { ...artist, categoryIds: artist.categoryIds.filter((id) => id !== removed.id) }
          : artist,
      );
      return note(
        { ...state, artists, cats: dropAt(state.cats, action.index) },
        `Removed ${removed.name}`,
      );
    }

    case "slide/add":
      return note(
        {
          ...state,
          slides: [
            ...state.slides,
            {
              id: newId(),
              /* Left empty for the editor to fill; the inputs show examples as placeholders. */
              pub: "",
              credit: "",
              src: "",
              pos: "50% 18%",
              posTablet: "",
              posMobile: "",
              posThumb: "",
              ink: "#fff",
              hidden: false,
            },
          ],
          slide: state.slides.length,
        },
        "Slide added to the banner",
      );

    case "slide/select":
      return { ...state, slide: action.index };

    case "slide/set":
      return { ...state, slides: patchAt(state.slides, state.slide, action.patch) };

    case "slide/move": {
      const slides = swap(state.slides, state.slide, action.delta);
      if (slides === state.slides) return state;
      return { ...state, slides, slide: state.slide + action.delta };
    }

    case "slide/remove":
      return note(
        {
          ...state,
          slides: dropAt(state.slides, state.slide),
          slide: Math.max(0, state.slide - 1),
        },
        "Slide removed from the banner",
      );

    case "block/setAlbum": {
      const block: Block = state.blocks[action.index];
      const album = state.albums.find((candidate) => candidate.id === action.albumId);
      return note(
        { ...state, blocks: patchAt(state.blocks, action.index, { albumId: action.albumId }) },
        `${block.label} now features ${album?.title || `the latest ${block.source} album`}`,
      );
    }

    case "media/replace": {
      const { content, drawer, count } = replaceMediaReferences(pickSiteContent(state), state.drawer, action.key, action.url);
      if (count === 0 && drawer === state.drawer) return state;
      return note(
        { ...state, ...content, drawer },
        `Replaced ${action.name}${count ? ` in ${count === 1 ? "1 place" : `${count} places`}` : ""}`,
      );
    }

    case "block/setImage": {
      const block: Block = state.blocks[action.index];
      return note(
        { ...state, blocks: patchAt(state.blocks, action.index, { image: action.image }) },
        `${block.label} ${action.image ? "image replaced" : "image removed"}`,
      );
    }

    case "block/toggle": {
      const block: Block = state.blocks[action.index];
      const blocks = patchAt(state.blocks, action.index, { on: !block.on });
      return note(
        { ...state, blocks },
        `${block.label} ${block.on ? "hidden" : "shown"} on the homepage`,
      );
    }

    case "list/reorder": {
      const { from, to } = action;
      switch (action.list) {
        case "cats":
          return { ...state, cats: moveItem(state.cats, from, to) };
        case "blocks":
          return { ...state, blocks: moveItem(state.blocks, from, to) };
        case "contacts":
          return { ...state, contacts: moveItem(state.contacts, from, to) };
        case "slides": {
          /* The slide being edited stays selected wherever it lands. */
          const selected = state.slides[state.slide]?.id;
          const slides = moveItem(state.slides, from, to);
          return {
            ...state,
            slides,
            slide: Math.max(0, slides.findIndex((slide) => slide.id === selected)),
          };
        }
      }
      return state;
    }

    case "home/reorder": {
      const { sections, heroPosition } = moveInHomeOrder(
        state.blocks,
        state.settings.heroPosition,
        action.from,
        action.to,
      );
      return { ...state, blocks: sections, settings: { ...state.settings, heroPosition } };
    }

    case "block/add": {
      const block: Block = {
        id: newId(),
        label: NEW_SECTION_LABEL[action.kind],
        kind: action.kind,
        /* Required by the schema; unused by Banner and Video sections. */
        source: action.source,
        on: true,
        albumId: null,
        image: "",
      };
      return note(
        { ...state, blocks: [...state.blocks, block] },
        `${block.label} section added at the bottom of the page`,
      );
    }

    case "block/setSource": {
      const block: Block = state.blocks[action.index];
      /* A picked album belongs to the old kind, so the section falls back to the latest of the new one. */
      return note(
        { ...state, blocks: patchAt(state.blocks, action.index, { source: action.source, albumId: null }) },
        `${block.label || "Section"} now shows ${action.source} albums`,
      );
    }

    case "block/setPoster": {
      const block: Block = state.blocks[action.index];
      return note(
        /* A different picture starts centred: the old focus pointed into another image. */
        { ...state, blocks: patchAt(state.blocks, action.index, { poster: action.poster, posterPos: "" }) },
        `${block.label || "Video section"} ${action.poster ? "poster set" : "poster removed"}`,
      );
    }

    case "block/setPosterPos":
      return { ...state, blocks: patchAt(state.blocks, action.index, { posterPos: action.position }) };

    case "block/setAutoplay": {
      const block: Block = state.blocks[action.index];
      return note(
        /* Full screen needs autoplay, so turning autoplay off turns it off too. */
        {
          ...state,
          blocks: patchAt(state.blocks, action.index, {
            autoplay: action.autoplay,
            ...(action.autoplay ? {} : { fullscreen: false }),
          }),
        },
        `${block.label || "Video section"}: autoplay ${action.autoplay ? "on" : "off"}`,
      );
    }

    case "block/setScrollPast": {
      const block: Block = state.blocks[action.index];
      return note(
        { ...state, blocks: patchAt(state.blocks, action.index, { scrollPast: action.scrollPast }) },
        `${block.label || "Video section"}: scroll past in one go ${action.scrollPast ? "on" : "off"}`,
      );
    }

    case "block/setFullscreen": {
      const block: Block = state.blocks[action.index];
      return note(
        /* A full-screen film is a muted, looping backdrop: it always autoplays. */
        {
          ...state,
          blocks: patchAt(state.blocks, action.index, {
            fullscreen: action.fullscreen,
            ...(action.fullscreen ? { autoplay: true } : {}),
          }),
        },
        `${block.label || "Video section"}: full screen ${action.fullscreen ? "on" : "off"}`,
      );
    }

    case "block/rename":
      return { ...state, blocks: patchAt(state.blocks, action.index, { label: action.label }) };

    case "block/remove": {
      const block: Block = state.blocks[action.index];
      /* A section taken from above the banner must not pull a section below it up past it. */
      const position = clampHeroPosition(state.settings.heroPosition, state.blocks.length);
      const heroPosition = action.index < position ? position - 1 : position;
      return note(
        { ...state, blocks: dropAt(state.blocks, action.index), settings: { ...state.settings, heroPosition } },
        `${block.label || "Section"} removed from the homepage`,
      );
    }

    case "toast":
      return { ...state, toast: action.message, toastTone: action.tone ?? "info" };

    case "restore":
      return {
        ...state,
        /* A draft stored before the visibility flags existed lacks them. */
        ...pickSiteContent(withVisibilityDefaults(action.content)),
        activity: action.activity,
        hydrated: true,
      };

    case "hydrated":
      return { ...state, hydrated: true };

    /* Silent: saves happen after every edit, so the activity feed records the
       edits themselves, not each save. */
    case "saved":
      return {
        ...state,
        revision: action.revision,
        baseline: action.baseline,
        source: "database",
        /* Lines logged while the save was in flight belong to the next one. */
        unsavedActivity: state.unsavedActivity.slice(
          0,
          Math.max(0, state.unsavedActivity.length - action.sentActivity),
        ),
        restoring: false,
      };

    case "rebased": {
      const merged = rebaseSiteContent(
        action.base,
        pickSiteContent(withVisibilityDefaults(pickSiteContent(state))),
        action.theirs,
      );
      /* A clash with an edit made mid-save: stay put; the next save is
         refused again and reports it. */
      if (!merged.ok) return state;
      return note(
        {
          ...state,
          ...merged.content,
          revision: action.revision,
          baseline: serializeContent(action.theirs),
          source: "database",
        },
        "Picked up changes published elsewhere; your edits are kept",
      );
    }

    case "history/restore":
      return {
        ...note(
          {
            ...state,
            ...pickSiteContent(withVisibilityDefaults(action.content)),
            drawer: null,
            slide: 0,
            /* The restore is the whole story of the next save. */
            unsavedActivity: [],
          },
          `Restored the site as of ${action.label}`,
        ),
        restoring: true,
      };

    case "autosave/pause":
      return {
        ...state,
        autosavePaused: action.paused,
        toast: action.paused
          ? "Auto-save paused — edits stay here until you save"
          : "Auto-save is back on",
        toastTone: "info",
      };
  }
}
