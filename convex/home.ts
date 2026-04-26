import { query } from "./_generated/server";
import { localeValidator } from "./schema";
import type { Doc, Id } from "./_generated/dataModel";

const FEATURED_LIMIT = 6;
const RECENT_LIMIT = 12;
const CATEGORY_POST_PREVIEW = 3;

function summarize(post: Doc<"post">): string | null {
  if (post.summary && post.summary.trim() !== "") return post.summary;
  const stripped = post.contentMarkdown
    .replace(/```[\s\S]*?```/g, "")
    .replace(/[#>*_`~-]/g, "")
    .replace(/\s+/g, " ")
    .trim();
  if (!stripped) return null;
  return stripped.slice(0, 180) + (stripped.length > 180 ? "…" : "");
}

/**
 * Aggregated landing-page query — used by `routes/index.tsx`.
 * Returns featured posts, recent posts, and category previews.
 */
export const landing = query({
  args: { locale: localeValidator },
  handler: async (ctx, args) => {
    const recentRaw = await ctx.db
      .query("post")
      .withIndex("locale_status_published", (q) =>
        q.eq("locale", args.locale).eq("status", "published")
      )
      .order("desc")
      .take(RECENT_LIMIT + FEATURED_LIMIT);

    const recent = recentRaw.filter((p) => p.deletedAt === null);

    const categoriesAll = await ctx.db
      .query("category")
      .withIndex("order")
      .collect();
    const categories = categoriesAll
      .filter((c) => c.deletedAt === null)
      .sort((a, b) => a.order - b.order);

    const categoryById = new Map(categories.map((c) => [c._id, c]));
    const authorIds = [...new Set(recent.map((p) => p.authorUserId))];
    const authors = await Promise.all(authorIds.map((id) => ctx.db.get(id)));
    const authorById = new Map<Id<"user">, Doc<"user">>(
      authors.filter(Boolean).map((u) => [u!._id, u!])
    );

    function toCard(post: Doc<"post">) {
      return {
        _id: post._id,
        slug: post.slug,
        title: post.title,
        summary: summarize(post),
        coverImageKey: post.coverImageKey,
        coverImageAlt: post.coverImageAlt,
        publishedAt: post.publishedAt,
        readingMinutes: post.readingMinutes,
        category: categoryById.get(post.categoryId)
          ? {
              _id: post.categoryId,
              slug: categoryById.get(post.categoryId)!.slug,
              name_ru: categoryById.get(post.categoryId)!.name_ru,
              name_en: categoryById.get(post.categoryId)!.name_en,
            }
          : null,
        author: authorById.get(post.authorUserId)
          ? {
              displayName: authorById.get(post.authorUserId)!.displayName,
              profileImage: authorById.get(post.authorUserId)!.profileImage,
            }
          : null,
      };
    }

    const featured = recent.slice(0, FEATURED_LIMIT).map(toCard);
    const rest = recent.slice(FEATURED_LIMIT, FEATURED_LIMIT + RECENT_LIMIT).map(toCard);

    const categoryPreviews = await Promise.all(
      categories.map(async (category) => {
        const posts = await ctx.db
          .query("post")
          .withIndex("category", (q) => q.eq("categoryId", category._id))
          .order("desc")
          .take(CATEGORY_POST_PREVIEW * 2);

        const filtered = posts
          .filter(
            (p) =>
              p.deletedAt === null &&
              p.status === "published" &&
              p.locale === args.locale
          )
          .slice(0, CATEGORY_POST_PREVIEW);

        return {
          _id: category._id,
          slug: category.slug,
          name_ru: category.name_ru,
          name_en: category.name_en,
          posts: filtered.map(toCard),
        };
      })
    );

    return {
      featured,
      recent: rest,
      categories: categoryPreviews,
    };
  },
});

export const sitemap = query({
  args: {},
  handler: async (ctx) => {
    const posts = await ctx.db.query("post").collect();
    return posts
      .filter((p) => p.deletedAt === null && p.status === "published")
      .map((p) => ({
        _id: p._id,
        locale: p.locale,
        slug: p.slug,
        translationGroupId: p.translationGroupId,
        publishedAt: p.publishedAt,
        updatedAt: p.updatedAt,
      }));
  },
});
