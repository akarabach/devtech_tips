"use node";

import { ConvexError, v } from "convex/values";
import { S3Client, PutObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { authAction } from "./utils";
import { requireEnv } from "./env";

const ALLOWED_CONTENT_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/avif",
  "image/gif",
]);

function buildR2Client() {
  const accountId = requireEnv("R2_ACCOUNT_ID");
  const accessKeyId = requireEnv("R2_ACCESS_KEY_ID");
  const secretAccessKey = requireEnv("R2_SECRET_ACCESS_KEY");

  return new S3Client({
    region: "auto",
    endpoint: `https://${accountId}.r2.cloudflarestorage.com`,
    credentials: { accessKeyId, secretAccessKey },
  });
}

function extensionForContentType(contentType: string): string {
  switch (contentType) {
    case "image/jpeg":
      return "jpg";
    case "image/png":
      return "png";
    case "image/webp":
      return "webp";
    case "image/avif":
      return "avif";
    case "image/gif":
      return "gif";
    default:
      return "bin";
  }
}

/**
 * Issues a presigned PUT URL for direct browser upload.
 * After upload, the client must call `imageAsset.register`.
 */
export const presignUploadUrl = authAction({
  args: {
    contentType: v.string(),
    folder: v.union(v.literal("covers"), v.literal("body")),
  },
  handler: async (ctx, args) => {
    if (!ctx.user.isAuthor) {
      throw new ConvexError("Only authors and admins can upload images");
    }
    if (!ALLOWED_CONTENT_TYPES.has(args.contentType)) {
      throw new ConvexError(
        `Unsupported content type "${args.contentType}". Allowed: ${[
          ...ALLOWED_CONTENT_TYPES,
        ].join(", ")}`
      );
    }

    const bucket = requireEnv("R2_BUCKET");
    const publicBaseUrl = requireEnv("R2_PUBLIC_BASE_URL");
    const ext = extensionForContentType(args.contentType);
    const key = `${args.folder}/${crypto.randomUUID()}.${ext}`;

    const client = buildR2Client();
    const command = new PutObjectCommand({
      Bucket: bucket,
      Key: key,
      ContentType: args.contentType,
    });

    const uploadUrl = await getSignedUrl(client, command, { expiresIn: 60 });

    return {
      uploadUrl,
      key,
      bucket,
      publicUrl: `${publicBaseUrl.replace(/\/$/, "")}/${key}`,
    };
  },
});
