/*
 * Pictures the site can actually show. On Cloudflare every frame is resized by
 * Cloudflare Images (next/image, and the upload encoder through the IMAGES
 * binding), which refuses inputs past these limits — next/image then answers
 * 403 "Blocked" and the frame stays empty on the homepage.
 * https://developers.cloudflare.com/images/get-started/limits/
 */

export const IMAGE_LIMITS = {
  /** Image area, 100 megapixels. */
  area: 100_000_000,
  /** Longest side (WebP and AVIF differ; uploads are checked as JPEG/PNG would be). */
  side: 12_000,
  /** Largest input the Images binding takes for re-encoding. */
  encodeBytes: 20 * 1024 * 1024,
} as const;

export type ImageSize = { width: number; height: number };

const u16be = (b: Uint8Array, i: number) => (b[i] << 8) | b[i + 1];
const u16le = (b: Uint8Array, i: number) => b[i] | (b[i + 1] << 8);
const u24le = (b: Uint8Array, i: number) => b[i] | (b[i + 1] << 8) | (b[i + 2] << 16);
const u32be = (b: Uint8Array, i: number) => ((b[i] << 24) >>> 0) + ((b[i + 1] << 16) | (b[i + 2] << 8) | b[i + 3]);
const ascii = (b: Uint8Array, i: number, n: number) => String.fromCharCode(...b.subarray(i, i + n));

/** JPEG: walk the segment markers to the first start-of-frame. */
function jpegSize(b: Uint8Array): ImageSize | null {
  let i = 2;
  while (i + 9 < b.length) {
    if (b[i] !== 0xff) return null;
    const marker = b[i + 1];
    /* Fill bytes and stand-alone markers carry no length. */
    if (marker === 0xff) {
      i += 1;
      continue;
    }
    if (marker === 0xd8 || (marker >= 0xd0 && marker <= 0xd7) || marker === 0x01) {
      i += 2;
      continue;
    }
    const isFrame = marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc;
    if (isFrame) return { height: u16be(b, i + 5), width: u16be(b, i + 7) };
    i += 2 + u16be(b, i + 2);
  }
  return null;
}

/**
 * Width and height read from the file header (JPEG, PNG, WebP), without
 * decoding a pixel. Null for other formats or a header it can't follow.
 */
export function readImageSize(bytes: Uint8Array): ImageSize | null {
  if (bytes.length < 30) return null;
  if (bytes[0] === 0xff && bytes[1] === 0xd8) return jpegSize(bytes);
  if (ascii(bytes, 1, 3) === "PNG" && ascii(bytes, 12, 4) === "IHDR") {
    return { width: u32be(bytes, 16), height: u32be(bytes, 20) };
  }
  if (ascii(bytes, 0, 4) === "RIFF" && ascii(bytes, 8, 4) === "WEBP") {
    const chunk = ascii(bytes, 12, 4);
    if (chunk === "VP8X") return { width: u24le(bytes, 24) + 1, height: u24le(bytes, 27) + 1 };
    if (chunk === "VP8 ") return { width: u16le(bytes, 26) & 0x3fff, height: u16le(bytes, 28) & 0x3fff };
    if (chunk === "VP8L") {
      const bits = bytes[21] | (bytes[22] << 8) | (bytes[23] << 16) | (bytes[24] << 24);
      return { width: (bits & 0x3fff) + 1, height: ((bits >> 14) & 0x3fff) + 1 };
    }
  }
  return null;
}

/**
 * Why a picture can't go on the site, or null when it can. Sizes it can't
 * read pass: the encoder reports its own failure.
 */
export function imageLimitProblem(size: ImageSize | null): string | null {
  if (!size) return null;
  const { width, height } = size;
  const megapixels = Math.round((width * height) / 1_000_000);
  if (width * height > IMAGE_LIMITS.area || Math.max(width, height) > IMAGE_LIMITS.side) {
    return (
      `That picture is ${width}×${height} px (${megapixels} MP). Cloudflare can only show pictures up to ` +
      `${IMAGE_LIMITS.side.toLocaleString("en")} px a side and ${IMAGE_LIMITS.area / 1_000_000} MP, ` +
      `so it would not load on the site. Export it smaller (e.g. 6000 px on the long side) and upload again.`
    );
  }
  return null;
}
