import { v } from "convex/values";
import { ConvexError } from "convex/values";
import { authQuery } from "./utils";

/**
 * List all post rows that share a translationGroupId.
 * Useful for the admin UI to show "translations of this article".
 */
export const listByGroup = authQuery({
  args: { translationGroupId: v.string() },
  handler: async (ctx, args) => {
    if (!ctx.user.isAuthor) {
      throw new ConvexError("Authors only");
    }

    const posts = await ctx.db
      .query("post")
      .withIndex("translation_group", (q) =>
        q.eq("translationGroupId", args.translationGroupId)
      )
      .collect();

    return posts
      .filter((p) => p.deletedAt === null)
      .map((p) => ({
        _id: p._id,
        locale: p.locale,
        slug: p.slug,
        title: p.title,
        status: p.status,
      }));
  },
});
