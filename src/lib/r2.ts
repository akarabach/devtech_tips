import { ConvexReactClient } from "convex/react";
import { api } from "../../convex/_generated/api";
import { env } from "@/env";

export type UploadFolder = "covers" | "body";

export type UploadedAsset = {
  key: string;
  bucket: string;
  publicUrl: string;
  contentType: string;
  sizeBytes: number;
};

/**
 * Client-side: presign + upload a file to R2, then register it in Convex.
 */
export async function uploadImage(input: {
  convex: ConvexReactClient;
  file: File;
  folder: UploadFolder;
}): Promise<UploadedAsset> {
  const { uploadUrl, key, bucket, publicUrl } = await input.convex.action(
    api.storage.presignUploadUrl,
    {
      contentType: input.file.type,
      folder: input.folder,
    }
  );

  const response = await fetch(uploadUrl, {
    method: "PUT",
    headers: { "Content-Type": input.file.type },
    body: input.file,
  });

  if (!response.ok) {
    throw new Error(`Upload failed: ${response.status} ${response.statusText}`);
  }

  const dimensions = await readImageDimensions(input.file).catch(() => null);

  await input.convex.mutation(api.imageAsset.register, {
    key,
    bucket,
    contentType: input.file.type,
    sizeBytes: input.file.size,
    width: dimensions?.width ?? null,
    height: dimensions?.height ?? null,
  });

  return {
    key,
    bucket,
    publicUrl,
    contentType: input.file.type,
    sizeBytes: input.file.size,
  };
}

export function publicUrlForKey(key: string | null | undefined): string | null {
  if (!key) return null;
  const base = env.VITE_CDN_BASE_URL.replace(/\/$/, "");
  return `${base}/${key}`;
}

function readImageDimensions(
  file: File
): Promise<{ width: number; height: number }> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const dims = { width: img.naturalWidth, height: img.naturalHeight };
      URL.revokeObjectURL(url);
      resolve(dims);
    };
    img.onerror = (event) => {
      URL.revokeObjectURL(url);
      reject(event);
    };
    img.src = url;
  });
}
