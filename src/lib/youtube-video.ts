/**
 * YouTube links for homepage Video sections. The section stores whatever the
 * editor pasted; only the 11-character video id is ever used to build the
 * embed and thumbnail addresses, so nothing typed reaches an iframe verbatim.
 */

const VIDEO_ID = /^[A-Za-z0-9_-]{11}$/;

const YOUTUBE_HOSTS = new Set([
  "youtube.com",
  "www.youtube.com",
  "m.youtube.com",
  "music.youtube.com",
  "youtube-nocookie.com",
  "www.youtube-nocookie.com",
]);

/**
 * The video id in a YouTube link, or null. Accepts watch?v=, youtu.be/,
 * /shorts/, /embed/, /live/ and /v/ forms.
 */
export function youtubeVideoId(link: string): string | null {
  let url: URL;
  try {
    url = new URL(link.trim());
  } catch {
    return null;
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") return null;

  const host = url.hostname.toLowerCase();
  let id: string | null = null;
  if (host === "youtu.be" || host === "www.youtu.be") {
    id = url.pathname.split("/")[1] ?? null;
  } else if (YOUTUBE_HOSTS.has(host)) {
    const [first, second] = url.pathname.split("/").filter(Boolean);
    if (first === "watch") id = url.searchParams.get("v");
    else if (first && ["shorts", "embed", "live", "v"].includes(first)) id = second ?? null;
  }
  return id && VIDEO_ID.test(id) ? id : null;
}

/** Start offset from `t=` / `start=` (e.g. 90, 90s, 1m30s), in whole seconds. */
export function youtubeStartSeconds(link: string): number {
  let raw: string | null = null;
  try {
    const url = new URL(link.trim());
    raw = url.searchParams.get("t") ?? url.searchParams.get("start");
  } catch {
    return 0;
  }
  if (!raw) return 0;
  if (/^\d+$/.test(raw)) return Number(raw);
  const match = /^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s)?$/.exec(raw);
  if (!match) return 0;
  const [, h = "0", m = "0", s = "0"] = match;
  return Number(h) * 3600 + Number(m) * 60 + Number(s);
}

/**
 * Privacy-enhanced embed: no YouTube cookies until the player is shown.
 * `ambient` is the autoplaying background form: muted (browsers allow
 * nothing else), looping (a one-video playlist is how YouTube loops), no
 * controls, keyboard or annotations, and scriptable so the page can pause it
 * when it scrolls away. YouTube still shows its title and logo at moments
 * (on load, when paused); its terms don't allow covering them.
 */
export function youtubeEmbedUrl(id: string, startSeconds = 0, { ambient = false } = {}): string {
  const params = new URLSearchParams({ autoplay: "1", rel: "0", playsinline: "1" });
  if (startSeconds > 0) params.set("start", String(startSeconds));
  if (ambient) {
    params.set("mute", "1");
    params.set("loop", "1");
    params.set("playlist", id);
    params.set("enablejsapi", "1");
    params.set("controls", "0");
    params.set("disablekb", "1");
    params.set("iv_load_policy", "3");
  }
  return `https://www.youtube-nocookie.com/embed/${id}?${params}`;
}

/** Tells an embed made with enablejsapi to play or pause (YouTube's iframe postMessage protocol). */
export function commandYoutubePlayer(frame: HTMLIFrameElement | null, command: "playVideo" | "pauseVideo") {
  frame?.contentWindow?.postMessage(JSON.stringify({ event: "command", func: command, args: [] }), "https://www.youtube-nocookie.com");
}

/** hqdefault (480px, letterboxed) exists for every video; small, for dashboard previews. */
export const youtubeThumbnailUrl = (id: string) => `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;

/**
 * Thumbnails sharpest first, for the page itself: maxresdefault (1280px) only
 * exists for HD uploads, sddefault (640px) for most, hqdefault for all.
 */
export const youtubeThumbnailUrls = (id: string) =>
  ["maxresdefault", "sddefault", "hqdefault"].map((size) => `https://i.ytimg.com/vi/${id}/${size}.jpg`);
