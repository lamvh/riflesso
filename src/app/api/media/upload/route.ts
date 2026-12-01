import { NextResponse } from "next/server";

import { hasAdminSession } from "@/lib/auth/require-admin-session";

import { IMAGE_LIMITS, imageLimitProblem, readImageSize } from "@/lib/media/image-delivery-limits";
import { optimizeImage } from "@/lib/media/optimize-image";
import { KEEPABLE } from "@/lib/media/optimize-image-shared";
import { compressionFromForm } from "@/lib/media/upload-compression";
import { changeMediaLabels } from "@/lib/media/media-label-store";
import { mediaKey, putObject, r2Config } from "@/lib/media/r2-storage";

/**
 * Takes a file from the dashboard, re-encodes pictures, stores the result in
 * R2 and returns the address to save on the record.
 *
 * Signed-in editors only: the proxy turns others away, and the handler checks
 * the session again so a matcher change cannot open it up.
 */
export const runtime = "nodejs";

const MAX_BYTES = 50 * 1024 * 1024;

const IMAGE_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/avif",
  "image/gif",
  "image/tiff",
]);

/** Videos are stored as they arrive; re-encoding them is a different job. */
const VIDEO_EXTENSIONS: Record<string, string> = {
  "video/mp4": "mp4",
  "video/webm": "webm",
  "video/quicktime": "mov",
};

const megabytes = (bytes: number) => `${(bytes / (1024 * 1024)).toFixed(1)}MB`;

export async function POST(request: Request) {
  if (!(await hasAdminSession())) {
    return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  }
  const config = r2Config();
  if (!config) {
    return NextResponse.json(
      { error: "Storage is not configured. Set the R2 environment variables." },
      { status: 503 },
    );
  }

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return NextResponse.json({ error: "The upload did not arrive as a form." }, { status: 400 });
  }
  const file = form.get("file");
  if (!(file instanceof File) || file.size === 0) {
    return NextResponse.json({ error: "Choose a file to upload." }, { status: 400 });
  }
  if (file.size > MAX_BYTES) {
    return NextResponse.json(
      { error: `That file is ${megabytes(file.size)}. The limit is ${megabytes(MAX_BYTES)}.` },
      { status: 413 },
    );
  }

  const isImage = IMAGE_TYPES.has(file.type);
  const videoExtension = VIDEO_EXTENSIONS[file.type];
  if (!isImage && !videoExtension) {
    return NextResponse.json(
      { error: "That file type can't be used. Upload a JPEG, PNG, WebP, AVIF or MP4." },
      { status: 415 },
    );
  }

  const input = Buffer.from(await file.arrayBuffer());
  /* Quality and size come from the dashboard's compression setting, clamped. */
  const compression = compressionFromForm(form);
  const keepAsIs = isImage && compression.original && (KEEPABLE[file.type] || file.type === "image/gif");

  /* Refuse what Cloudflare Images can't resize: kept as is, it would be stored
     but never load on the site; compressed, the encoder would refuse it. */
  if (isImage) {
    const problem = imageLimitProblem(readImageSize(input));
    if (problem) return NextResponse.json({ error: problem }, { status: 413 });
    if (!keepAsIs && input.length > IMAGE_LIMITS.encodeBytes) {
      return NextResponse.json(
        {
          error: `That picture is ${megabytes(input.length)}. Compression can take at most ${megabytes(IMAGE_LIMITS.encodeBytes)}; export it smaller and upload again.`,
        },
        { status: 413 },
      );
    }
  }

  try {
    const stored = !isImage
      ? { body: input, contentType: file.type, extension: videoExtension, width: 0, height: 0 }
      : keepAsIs
        ? { body: input, contentType: file.type, extension: KEEPABLE[file.type]?.extension ?? "gif", width: 0, height: 0 }
        : await optimizeImage(input, {
            animated: file.type === "image/gif",
            /* "Original" on a format browsers can't show (TIFF) still converts, at full quality. */
            quality: compression.original ? 100 : compression.quality,
            maxEdge: compression.maxEdge,
          });

    const key = mediaKey(file.name, stored.extension);
    const url = await putObject({
      config,
      key,
      body: stored.body,
      contentType: stored.contentType,
    });

    /* Filed here, in the same request that stored it, so a picture never
       lands unfiled because a follow-up request after the batch failed. */
    const filed = await fileInFolder(key, form.get("folder"));

    return NextResponse.json({
      url,
      key,
      ...filed,
      bytes: stored.body.length,
      originalBytes: file.size,
      width: stored.width,
      height: stored.height,
    });
  } catch (error) {
    const reason = error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json({ error: `Upload failed: ${reason}` }, { status: 502 });
  }
}

/**
 * Puts a fresh upload in the folder the editor had open. The file is already
 * stored, so a failure is reported next to the address instead of failing the
 * upload; the dashboard can retry the filing on its own.
 */
async function fileInFolder(key: string, folder: FormDataEntryValue | null) {
  if (typeof folder !== "string" || !folder.trim()) return {};
  const result = await changeMediaLabels([key], { folder });
  return result.ok ? { folder: result.labels[key]?.folder ?? "" } : { folderError: result.error };
}
