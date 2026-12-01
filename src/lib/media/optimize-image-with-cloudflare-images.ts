import "server-only";

import { getCloudflareContext } from "@opennextjs/cloudflare";

import {
  KEEPABLE,
  MAX_EDGE,
  QUALITY,
  smallest,
  type OptimizeOptions,
  type OptimizedImage,
} from "./optimize-image-shared";

/*
 * Workers encoder. sharp cannot run on Workers, so pictures go through the
 * Cloudflare Images binding (`IMAGES` in wrangler.jsonc) instead, following the
 * same rules: fit inside the longest edge, try WebP and JPEG, keep a lean original,
 * store whichever is smallest.
 *
 * Only the slice of the binding this file uses is typed here, so the project
 * does not need @cloudflare/workers-types.
 * https://developers.cloudflare.com/images/transform-images/bindings/
 */

type ImageInfo = { format: string; fileSize?: number; width?: number; height?: number };

type ImagesBinding = {
  info(stream: ReadableStream<Uint8Array>): Promise<ImageInfo>;
  input(stream: ReadableStream<Uint8Array>): {
    transform(options: { width?: number; height?: number; fit?: "scale-down" }): {
      output(options: { format: string; quality?: number }): Promise<{ response(): Response }>;
    };
  };
};


async function imagesBinding(): Promise<ImagesBinding> {
  const { env } = await getCloudflareContext({ async: true });
  const binding = (env as unknown as { IMAGES?: ImagesBinding }).IMAGES;
  if (!binding) throw new Error("The IMAGES binding is missing from wrangler.jsonc");
  return binding;
}

/** Size after fitting inside the longest edge without enlarging — what scale-down produces. */
function fitted(width: number, height: number, maxEdge: number) {
  const scale = Math.min(1, maxEdge / Math.max(width, height, 1));
  return { width: Math.round(width * scale), height: Math.round(height * scale) };
}

export async function optimizeImageWithCloudflareImages(
  input: Buffer,
  { animated = false, quality = QUALITY, maxEdge = MAX_EDGE }: OptimizeOptions = {},
): Promise<OptimizedImage> {
  const images = await imagesBinding();
  /* One copy of the bytes; every read below streams from it. */
  const source = new Blob([new Uint8Array(input)]);
  const info = await images.info(source.stream());
  const width = info.width ?? 0;
  const height = info.height ?? 0;
  const keepable = KEEPABLE[info.format];

  /* GIFs are stored as they arrive: re-encoding through the binding would keep
     only the first frame. */
  if (animated || info.format === "image/gif") {
    return { body: input, contentType: "image/gif", extension: "gif", width, height };
  }

  const size = fitted(width, height, maxEdge);
  const encode = async (format: string, extension: string): Promise<OptimizedImage> => {
    const result = await images
      .input(source.stream())
      .transform({ width: maxEdge, height: maxEdge, fit: "scale-down" })
      .output({ format, quality });
    const body = Buffer.from(await result.response().arrayBuffer());
    return { body, contentType: format, extension, ...size };
  };

  /* JPEG often beats WebP on grain; PNG sources may carry alpha, so they skip it.
     Both encodes run at once: the binding does the work, the Worker only waits. */
  const candidates = await Promise.all([
    encode("image/webp", "webp"),
    ...(info.format === "image/jpeg" ? [encode("image/jpeg", "jpg")] : []),
  ]);

  /* An original that is already lean and needs no resizing is left untouched. */
  if (keepable && Math.max(width, height) <= maxEdge) {
    candidates.push({ body: input, ...keepable, width, height });
  }

  return smallest(candidates);
}
