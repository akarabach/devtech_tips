import { ConvexError, v } from "convex/values";
import { authMutation } from "./utils";
import { logEvent } from "./audit";

/**
 * Records an image asset row after the client uploads to R2 via the
 * presigned URL from `storage.presignUploadUrl`.
 */
export const register = authMutation({
  args: {
    key: v.string(),
    bucket: v.string(),
    contentType: v.string(),
    sizeBytes: v.nullable(v.float64()),
    width: v.nullable(v.float64()),
    height: v.nullable(v.float64()),
  },
  handler: async (ctx, args) => {
    if (!ctx.user.isAuthor) {
      throw new ConvexError("Only authors and admins can register images");
    }

    const id = await ctx.db.insert("imageAsset", {
      key: args.key,
      bucket: args.bucket,
      contentType: args.contentType,
      sizeBytes: args.sizeBytes,
      width: args.width,
      height: args.height,
      uploadedByUserId: ctx.user._id,
      createdAt: Date.now(),
    });

    await logEvent(ctx, {
      action: "image.uploaded",
      resourceType: "image",
      resourceId: id,
      metadata: JSON.stringify({ key: args.key }),
    });

    return id;
  },
});
