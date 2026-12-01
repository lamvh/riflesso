"use client";

import { useState } from "react";

import { appendCompression } from "@/lib/media/upload-compression";

import { useAdmin } from "../admin-store";
import { currentUploadCompression } from "../use-upload-compression";

/**
 * Sends picked or dropped files to R2 and hands back their addresses. Pictures
 * are resized and re-encoded on the way, so the toast reports what the file
 * became. Shared by the upload buttons and the drop zones.
 */

type UploadResult = {
  url?: string;
  key?: string;
  bytes?: number;
  originalBytes?: number;
  /** The folder the route filed the file in, when one was asked for. */
  folder?: string;
  /** Why filing failed; the file itself was stored. */
  folderError?: string;
  error?: string;
};

/**
 * One stored file: its public address and its object key in the bucket.
 * `folder` is set when the upload route already filed it there.
 */
export type UploadedFile = { url: string; key: string; folder?: string };

/**
 * Files in flight at once. Each upload mostly waits on the image encoder and
 * the bucket, so a few in parallel cut a batch's wait without crowding the Worker.
 */
const UPLOAD_CONCURRENCY = 3;

/** How far a batch has got, for "Uploading 2 of 5…". */
export type UploadProgress = { done: number; total: number } | null;

const size = (bytes: number) =>
  bytes >= 1024 * 1024
    ? `${(bytes / (1024 * 1024)).toFixed(1)}MB`
    : `${Math.max(1, Math.round(bytes / 1024))}KB`;

/** Button/overlay text while a batch runs. */
export const uploadingLabel = (progress: UploadProgress) =>
  progress && progress.total > 1 ? `Uploading ${Math.min(progress.done + 1, progress.total)} of ${progress.total}…` : "Uploading…";

/** `folder`: file every upload there as part of its own request ('' or omitted = unfiled). */
export function useMediaUpload({ folder }: { folder?: string } = {}) {
  const { dispatch } = useAdmin();
  const [progress, setProgress] = useState<UploadProgress>(null);

  /** Upload one file; resolves to where it went, or null after toasting why not. */
  const uploadOne = async (file: File): Promise<(UploadedFile & { note: string }) | null> => {
    try {
      const body = new FormData();
      body.append("file", file);
      /* Read per file, so a change mid-batch applies to the files still to go. */
      appendCompression(body, currentUploadCompression());
      if (folder) body.append("folder", folder);
      const response = await fetch("/api/media/upload", { method: "POST", body });
      const result = (await response.json()) as UploadResult;
      if (!response.ok || !result.url) {
        dispatch({ type: "toast", message: `${file.name}: ${result.error ?? "Upload failed. Try again."}`, tone: "error" });
        return null;
      }
      const note =
        result.originalBytes && result.bytes && result.bytes < result.originalBytes
          ? `${size(result.originalBytes)} down to ${size(result.bytes)}`
          : "";
      if (result.folderError) {
        dispatch({ type: "toast", message: `${file.name}: uploaded, but not filed in ${folder}. ${result.folderError}`, tone: "error" });
      }
      return { url: result.url, key: result.key ?? "", folder: result.folder, note };
    } catch {
      dispatch({ type: "toast", message: "Upload failed. Check the connection and try again.", tone: "error" });
      return null;
    }
  };

  /**
   * Upload files a few at a time (UPLOAD_CONCURRENCY). `onEach` hears about
   * every file the moment it is stored, so a long batch fills in as it goes;
   * the promise resolves to every file that made it, in the order picked.
   */
  const upload = async (files: File[], onEach?: (file: UploadedFile) => void): Promise<UploadedFile[]> => {
    if (files.length === 0) return [];
    setProgress({ done: 0, total: files.length });
    try {
      const results: (UploadedFile | null)[] = new Array(files.length).fill(null);
      let lastNote = "";
      let next = 0;
      let finished = 0;
      /* Each lane takes the next waiting file until none are left. */
      const lane = async () => {
        while (next < files.length) {
          const index = next++;
          const done = await uploadOne(files[index]);
          if (done) {
            const { note, ...saved } = done;
            results[index] = saved;
            lastNote = note;
            onEach?.(saved);
          }
          finished += 1;
          setProgress({ done: finished, total: files.length });
        }
      };
      await Promise.all(Array.from({ length: Math.min(UPLOAD_CONCURRENCY, files.length) }, lane));
      const stored = results.filter((file): file is UploadedFile => file !== null);
      if (stored.length > 0) {
        dispatch({
          type: "toast",
          message:
            files.length === 1
              ? lastNote
                ? `Uploaded, ${lastNote}`
                : "Uploaded"
              : `Uploaded ${stored.length} of ${files.length} files`,
        });
      }
      return stored;
    } finally {
      setProgress(null);
    }
  };

  return { upload, busy: progress !== null, progress };
}

/** Files from a drop or picker that match an `accept` list such as "image/*,video/mp4". */
export function acceptedFiles(list: FileList | null, accept: string): File[] {
  const rules = accept.split(",").map((rule) => rule.trim()).filter(Boolean);
  return [...(list ?? [])].filter((file) =>
    rules.some((rule) =>
      rule.endsWith("/*") ? file.type.startsWith(rule.slice(0, -1)) : file.type === rule,
    ),
  );
}
