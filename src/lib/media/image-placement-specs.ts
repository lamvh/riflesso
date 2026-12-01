import { IMAGE_LIMITS } from "./image-delivery-limits";

/*
 * Recommended picture sizes, one row per place the site shows a picture.
 * Each comes from how that place draws it (see the component named in
 * `where`), at twice the CSS size so it stays sharp on high-density screens.
 * Shown to editors on the Media screen; client-safe.
 */

export type ImagePlacementSpec = {
  place: string;
  /** Recommended pixel size, long edge first where the ratio is free. */
  size: string;
  ratio: string;
  note: string;
};

export const IMAGE_PLACEMENT_SPECS: ImagePlacementSpec[] = [
  {
    place: "Hero banner slide",
    size: "3200 × 2133 px",
    ratio: "3:2 landscape",
    note: "Full screen width (1440 × 735 on desktop). Tablet and phone crop a tall slice from the same picture, so keep the subject away from the edges, and set the focus per screen in the hero editor.",
  },
  {
    place: "Album frames (homepage rails, album view)",
    size: "2400 px long edge",
    ratio: "Any — kept as shot",
    note: "Rail cards are 350 px tall at the frame's own width; the album view draws it up to the screen's height.",
  },
  {
    place: "Banner / Full-bleed section",
    size: "3200 px wide",
    ratio: "Any — shown at full width",
    note: "Drawn edge to edge at the picture's own ratio, so its height is the frame's height.",
  },
  {
    place: "Video poster",
    size: "3200 × 1800 px",
    ratio: "16:9",
    note: "YouTube sections crop it to 16:9 (Crop poster sets the focus); file videos show it whole, at most a screen tall.",
  },
  {
    place: "Artist portrait",
    size: "1600 × 2130 px",
    ratio: "3:4 portrait",
    note: "Cropped to 3:4 from the centre, up to 521 px wide on the artists page.",
  },
  {
    place: "Share image (SEO)",
    size: "1200 × 630 px",
    ratio: "1.91:1",
    note: "What link previews show on social apps and chat.",
  },
];

/** The rules every upload must meet, as editor-facing lines. */
export const IMAGE_UPLOAD_RULES: string[] = [
  `At most ${IMAGE_LIMITS.side.toLocaleString("en")} px on the long side and ${IMAGE_LIMITS.area / 1_000_000} megapixels — larger pictures can't be shown on the site and are refused.`,
  `With compression on, files up to ${IMAGE_LIMITS.encodeBytes / (1024 * 1024)} MB; with it off, up to 50 MB.`,
  "JPEG, PNG, WebP or AVIF; TIFF is converted. Export in sRGB.",
  "Compression Balanced keeps 2400 px on the long side; use High quality (3200 px) for the hero, banners and posters.",
];

export type LightroomSetting = { section: string; setting: string; value: string };

/**
 * Lightroom Classic export settings that produce files matching the sizes
 * above, named as the Export dialog names them. Save them as two presets:
 * 3200 px for the hero, banners and posters, 2400 px for album frames.
 */
export const LIGHTROOM_EXPORT: LightroomSetting[] = [
  { section: "File Settings", setting: "Image Format", value: "JPEG" },
  { section: "File Settings", setting: "Quality", value: "85" },
  { section: "File Settings", setting: "Color Space", value: "sRGB" },
  { section: "File Settings", setting: "Limit File Size To", value: "Off" },
  {
    section: "Image Sizing",
    setting: "Resize to Fit",
    value: "Long Edge · 3200 px (hero, banner, poster) or 2400 px (album frames) · Don't Enlarge on",
  },
  { section: "Image Sizing", setting: "Resolution", value: "72 pixels per inch (ignored on the web)" },
  { section: "Output Sharpening", setting: "Sharpen For", value: "Screen · Amount Standard" },
  { section: "Metadata", setting: "Include", value: "Copyright & Contact Info Only · Remove Location Info on" },
  { section: "Watermarking", setting: "Watermark", value: "Off" },
];

/** How to upload a file exported with the settings above. */
export const LIGHTROOM_UPLOAD_TIP =
  "These files are already sized and compressed: upload them with Compression off, so they are stored as exported instead of being re-encoded (Balanced would also shrink a 3200 px export to 2400 px). A 3200 px JPEG at quality 85 is usually 1–3 MB.";
