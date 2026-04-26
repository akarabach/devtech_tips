import { ConvexError, v } from "convex/values";
import { internalQuery, query } from "./_generated/server";
import {
  authMutation,
  authorMutation,
  authQuery,
} from "./utils";
import { logEvent } from "./audit";
import { localeValidator, postStatusValidator } from "./schema";
import { assertCanEditPost, getPostOrThrow } from "./postAccess";
import type { Doc, Id } from "./_generated/dataModel";
import type { QueryCtx } from "./_generated/server";

const READING_WORDS_PER_MINUTE = 200;

function estimateReadingMinutes(markdown: string): number {
  const words = markdown.trim().split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / READING_WORDS_PER_MINUTE));
}

function makeTranslationGroupId(): string {
  return crypto.randomUUID();
}

async function ensureUniqueSlug(
  db: QueryCtx["db"],
  locale: "ru" | "en",
  slug: string,
  excludeId: Id<"post"> | null
): Promise<void> {
  const existing = await db
    .query("post")
    .withIndex("locale_slug", (q) => q.eq("locale", locale).eq("slug", slug))
    .first();
  if (existing && existing._id !== excludeId) {
    throw new ConvexError(
      `Post with slug "${slug}" already exists for locale ${locale}`
    );
  }
}

async function loadAuthorMap(
  db: QueryCtx["db"],
  posts: Array<Doc<"post">>
) {
  const ids = [...new Set(posts.map((p) => p.authorUserId))];
  const authors = await Promise.all(ids.map((id) => db.get(id)));
  return new Map(authors.filter(Boolean).map((u) => [u!._id, u!]));
}

async function loadCategoryMap(
  db: QueryCtx["db"],
  posts: Array<Doc<"post">>
) {
  const ids = [...new Set(posts.map((p) => p.categoryId))];
  const cats = await Promise.all(ids.map((id) => db.get(id)));
  return new Map(cats.filter(Boolean).map((c) => [c!._id, c!]));
}

async function loadTagMapForPosts(
  db: QueryCtx["db"],
  postIds: Array<Id<"post">>
) {
  const links = (
    await Promise.all(
      postIds.map((id) =>
        db
          .query("postTag")
          .withIndex("post", (q) => q.eq("postId", id))
          .collect()
      )
    )
  ).flat();

  const tagIds = [...new Set(links.map((l) => l.tagId))];
  const tags = await Promise.all(tagIds.map((id) => db.get(id)));
  const tagById = new Map(tags.filter(Boolean).map((t) => [t!._id, t!]));

  const map = new Map<Id<"post">, Array<Doc<"tag">>>();
  for (const link of links) {
    const tag = tagById.get(link.tagId);
    if (!tag || tag.deletedAt !== null) continue;
    if (!map.has(link.postId)) map.set(link.postId, []);
    map.get(link.postId)!.push(tag);
  }
  return map;
}

function summarize(post: Doc<"post">): string | null {
  if (post.summary && post.summary.trim() !== "") return post.summary;
  const stripped = post.contentMarkdown
    .replace(/```[\s\S]*?```/g, "")
    .replace(/[#>*_`~-]/g, "")
    .replace(/\s+/g, " ")
    .trim();
  if (!stripped) return null;
  return stripped.slice(0, 200) + (stripped.length > 200 ? "…" : "");
}

/**
 * Public listing of published posts for a locale.
 */
export const listPublishedByLocale = query({
  args: {
    locale: localeValidator,
    limit: v.nullable(v.float64()),
    cursor: v.nullable(v.string()),
  },
  handler: async (ctx, args) => {
    const cap = Math.min(Math.max(args.limit ?? 20, 1), 50);

    const result = await ctx.db
      .query("post")
      .withIndex("locale_status_published", (q) =>
        q.eq("locale", args.locale).eq("status", "published")
      )
      .order("desc")
      .paginate({
        cursor: args.cursor,
        numItems: cap,
      });

    const filtered = result.page.filter((p) => p.deletedAt === null);
    const [authorMap, categoryMap, tagMap] = await Promise.all([
      loadAuthorMap(ctx.db, filtered),
      loadCategoryMap(ctx.db, filtered),
      loadTagMapForPosts(
        ctx.db,
        filtered.map((p) => p._id)
      ),
    ]);

    return {
      page: filtered.map((post) => ({
        _id: post._id,
        slug: post.slug,
        locale: post.locale,
        title: post.title,
        summary: summarize(post),
        coverImageKey: post.coverImageKey,
        coverImageAlt: post.coverImageAlt,
        publishedAt: post.publishedAt,
        readingMinutes: post.readingMinutes,
        category: categoryMap.get(post.categoryId)
          ? {
              _id: post.categoryId,
              slug: categoryMap.get(post.categoryId)!.slug,
              name_ru: categoryMap.get(post.categoryId)!.name_ru,
              name_en: categoryMap.get(post.categoryId)!.name_en,
            }
          : null,
        author: authorMap.get(post.authorUserId)
          ? {
              _id: post.authorUserId,
              displayName: authorMap.get(post.authorUserId)!.displayName,
              profileImage: authorMap.get(post.authorUserId)!.profileImage,
            }
          : null,
        tags: (tagMap.get(post._id) ?? []).map((t) => ({
          _id: t._id,
          slug: t.slug,
          name_ru: t.name_ru,
          name_en: t.name_en,
        })),
      })),
      isDone: result.isDone,
      continueCursor: result.continueCursor,
    };
  },
});

/**
 * Public single-post lookup (used by SSR).
 */
export const getBySlugForRender = query({
  args: { locale: localeValidator, slug: v.string() },
  handler: async (ctx, args) => {
    const post = await ctx.db
      .query("post")
      .withIndex("locale_slug", (q) =>
        q.eq("locale", args.locale).eq("slug", args.slug)
      )
      .first();

    if (
      !post ||
      post.deletedAt !== null ||
      post.status !== "published"
    ) {
      return null;
    }

    const [author, category, tagLinks, translations] = await Promise.all([
      ctx.db.get(post.authorUserId),
      ctx.db.get(post.categoryId),
      ctx.db
        .query("postTag")
        .withIndex("post", (q) => q.eq("postId", post._id))
        .collect(),
      ctx.db
        .query("post")
        .withIndex("translation_group", (q) =>
          q.eq("translationGroupId", post.translationGroupId)
        )
        .collect(),
    ]);

    const tagDocs = await Promise.all(
      tagLinks.map((link) => ctx.db.get(link.tagId))
    );
    const tags = tagDocs
      .filter((t): t is Doc<"tag"> => Boolean(t) && t!.deletedAt === null)
      .map((t) => ({
        _id: t._id,
        slug: t.slug,
        name_ru: t.name_ru,
        name_en: t.name_en,
      }));

    return {
      _id: post._id,
      locale: post.locale,
      translationGroupId: post.translationGroupId,
      slug: post.slug,
      title: post.title,
      summary: summarize(post),
      contentMarkdown: post.contentMarkdown,
      coverImageKey: post.coverImageKey,
      coverImageAlt: post.coverImageAlt,
      publishedAt: post.publishedAt,
      updatedAt: post.updatedAt,
      readingMinutes: post.readingMinutes,
      seoTitle: post.seoTitle,
      seoDescription: post.seoDescription,
      author: author
        ? {
            _id: author._id,
            displayName: author.displayName,
            profileImage: author.profileImage,
            bio: author.bio,
          }
        : null,
      category: category
        ? {
            _id: category._id,
            slug: category.slug,
            name_ru: category.name_ru,
            name_en: category.name_en,
          }
        : null,
      tags,
      translations: translations
        .filter((t) => t.deletedAt === null && t.status === "published")
        .map((t) => ({
          _id: t._id,
          locale: t.locale,
          slug: t.slug,
          title: t.title,
        })),
    };
  },
});

/**
 * Internal version that returns posts in any status (used in admin SSR).
 */
export const internalGetById = internalQuery({
  args: { postId: v.id("post") },
  handler: async (ctx, args) => {
    return await ctx.db.get(args.postId);
  },
});

/**
 * List posts by category.
 */
export const listByCategory = query({
  args: {
    locale: localeValidator,
    categorySlug: v.string(),
    limit: v.nullable(v.float64()),
  },
  handler: async (ctx, args) => {
    const cap = Math.min(Math.max(args.limit ?? 30, 1), 100);

    const category = await ctx.db
      .query("category")
      .withIndex("slug", (q) => q.eq("slug", args.categorySlug))
      .first();
    if (!category || category.deletedAt !== null) {
      return { category: null, posts: [] };
    }

    const posts = await ctx.db
      .query("post")
      .withIndex("category", (q) => q.eq("categoryId", category._id))
      .order("desc")
      .take(cap * 3);

    const filtered = posts.filter(
      (p) =>
        p.deletedAt === null &&
        p.status === "published" &&
        p.locale === args.locale
    );
    const trimmed = filtered.slice(0, cap);

    const authorMap = await loadAuthorMap(ctx.db, trimmed);

    return {
      category: {
        _id: category._id,
        slug: category.slug,
        name_ru: category.name_ru,
        name_en: category.name_en,
        description_ru: category.description_ru,
        description_en: category.description_en,
      },
      posts: trimmed.map((p) => ({
        _id: p._id,
        slug: p.slug,
        title: p.title,
        summary: summarize(p),
        coverImageKey: p.coverImageKey,
        coverImageAlt: p.coverImageAlt,
        publishedAt: p.publishedAt,
        readingMinutes: p.readingMinutes,
        category: {
          slug: category.slug,
          name_ru: category.name_ru,
          name_en: category.name_en,
        },
        author: authorMap.get(p.authorUserId)
          ? {
              displayName: authorMap.get(p.authorUserId)!.displayName,
              profileImage: authorMap.get(p.authorUserId)!.profileImage,
            }
          : null,
      })),
    };
  },
});

/**
 * List posts by tag.
 */
export const listByTag = query({
  args: {
    locale: localeValidator,
    tagSlug: v.string(),
    limit: v.nullable(v.float64()),
  },
  handler: async (ctx, args) => {
    const cap = Math.min(Math.max(args.limit ?? 30, 1), 100);

    const tag = await ctx.db
      .query("tag")
      .withIndex("slug", (q) => q.eq("slug", args.tagSlug))
      .first();
    if (!tag || tag.deletedAt !== null) {
      return { tag: null, posts: [] };
    }

    const links = await ctx.db
      .query("postTag")
      .withIndex("tag", (q) => q.eq("tagId", tag._id))
      .collect();

    const postDocs = await Promise.all(
      links.map((link) => ctx.db.get(link.postId))
    );
    const posts = postDocs
      .filter(
        (p): p is Doc<"post"> =>
          Boolean(p) &&
          p!.deletedAt === null &&
          p!.status === "published" &&
          p!.locale === args.locale
      )
      .sort((a, b) => (b.publishedAt ?? 0) - (a.publishedAt ?? 0))
      .slice(0, cap);

    const [authorMap, categoryMap] = await Promise.all([
      loadAuthorMap(ctx.db, posts),
      loadCategoryMap(ctx.db, posts),
    ]);

    return {
      tag: {
        _id: tag._id,
        slug: tag.slug,
        name_ru: tag.name_ru,
        name_en: tag.name_en,
      },
      posts: posts.map((p) => {
        const cat = categoryMap.get(p.categoryId);
        return {
          _id: p._id,
          slug: p.slug,
          title: p.title,
          summary: summarize(p),
          coverImageKey: p.coverImageKey,
          coverImageAlt: p.coverImageAlt,
          publishedAt: p.publishedAt,
          readingMinutes: p.readingMinutes,
          category: cat
            ? {
                slug: cat.slug,
                name_ru: cat.name_ru,
                name_en: cat.name_en,
              }
            : null,
          author: authorMap.get(p.authorUserId)
            ? {
                displayName: authorMap.get(p.authorUserId)!.displayName,
                profileImage: authorMap.get(p.authorUserId)!.profileImage,
              }
            : null,
        };
      }),
    };
  },
});

/**
 * Admin/author-facing listing (all statuses, all locales).
 */
export const adminList = authQuery({
  args: {
    locale: v.nullable(localeValidator),
    status: v.nullable(postStatusValidator),
  },
  handler: async (ctx, args) => {
    if (!ctx.user.isAuthor) {
      throw new ConvexError("Authors only");
    }

    const all = await ctx.db.query("post").collect();
    const filtered = all
      .filter((p) => p.deletedAt === null)
      .filter((p) => (args.locale === null ? true : p.locale === args.locale))
      .filter((p) => (args.status === null ? true : p.status === args.status))
      .filter((p) =>
        ctx.user.isAdmin ? true : p.authorUserId === ctx.user._id
      )
      .sort((a, b) => b.updatedAt - a.updatedAt);

    const [authorMap, categoryMap] = await Promise.all([
      loadAuthorMap(ctx.db, filtered),
      loadCategoryMap(ctx.db, filtered),
    ]);

    return filtered.map((p) => ({
      _id: p._id,
      slug: p.slug,
      locale: p.locale,
      translationGroupId: p.translationGroupId,
      title: p.title,
      status: p.status,
      publishedAt: p.publishedAt,
      updatedAt: p.updatedAt,
      author: authorMap.get(p.authorUserId)?.displayName ?? null,
      category: categoryMap.get(p.categoryId)?.slug ?? null,
    }));
  },
});

export const adminGet = authQuery({
  args: { id: v.id("post") },
  handler: async (ctx, args) => {
    if (!ctx.user.isAuthor) {
      throw new ConvexError("Authors only");
    }
    const post = await ctx.db.get(args.id);
    if (!post || post.deletedAt !== null) {
      throw new ConvexError("Post not found");
    }
    if (!ctx.user.isAdmin && post.authorUserId !== ctx.user._id) {
      throw new ConvexError("You don't have access to this post");
    }

    const tagLinks = await ctx.db
      .query("postTag")
      .withIndex("post", (q) => q.eq("postId", post._id))
      .collect();

    return {
      ...post,
      tagIds: tagLinks.map((l) => l.tagId),
    };
  },
});

export const create = authorMutation({
  args: {
    locale: localeValidator,
    translationGroupId: v.nullable(v.string()),
    slug: v.string(),
    title: v.string(),
    summary: v.nullable(v.string()),
    contentMarkdown: v.string(),
    contentBlocks: v.nullable(v.string()),
    coverImageKey: v.nullable(v.string()),
    coverImageAlt: v.nullable(v.string()),
    categoryId: v.id("category"),
    tagIds: v.array(v.id("tag")),
    seoTitle: v.nullable(v.string()),
    seoDescription: v.nullable(v.string()),
  },
  handler: async (ctx, args) => {
    await ensureUniqueSlug(ctx.db, args.locale, args.slug, null);

    const category = await ctx.db.get(args.categoryId);
    if (!category || category.deletedAt !== null) {
      throw new ConvexError("Category not found");
    }

    const groupId = args.translationGroupId ?? makeTranslationGroupId();
    const now = Date.now();

    const id = await ctx.db.insert("post", {
      locale: args.locale,
      translationGroupId: groupId,
      slug: args.slug,
      title: args.title,
      summary: args.summary,
      contentMarkdown: args.contentMarkdown,
      contentBlocks: args.contentBlocks,
      coverImageKey: args.coverImageKey,
      coverImageAlt: args.coverImageAlt,
      categoryId: args.categoryId,
      authorUserId: ctx.user._id,
      status: "draft",
      publishedAt: null,
      readingMinutes: estimateReadingMinutes(args.contentMarkdown),
      seoTitle: args.seoTitle,
      seoDescription: args.seoDescription,
      deletedAt: null,
      createdAt: now,
      updatedAt: now,
    });

    for (const tagId of dedupe(args.tagIds)) {
      await ctx.db.insert("postTag", { postId: id, tagId });
    }

    await logEvent(ctx, {
      action: args.translationGroupId
        ? "post.translation_added"
        : "post.created",
      resourceType: "post",
      resourceId: id,
      metadata: JSON.stringify({
        locale: args.locale,
        translationGroupId: groupId,
      }),
    });

    return { postId: id, translationGroupId: groupId };
  },
});

export const update = authorMutation({
  args: {
    id: v.id("post"),
    slug: v.string(),
    title: v.string(),
    summary: v.nullable(v.string()),
    contentMarkdown: v.string(),
    contentBlocks: v.nullable(v.string()),
    coverImageKey: v.nullable(v.string()),
    coverImageAlt: v.nullable(v.string()),
    categoryId: v.id("category"),
    tagIds: v.array(v.id("tag")),
    seoTitle: v.nullable(v.string()),
    seoDescription: v.nullable(v.string()),
  },
  handler: async (ctx, args) => {
    const post = await getPostOrThrow(ctx.db, args.id);
    assertCanEditPost(post, ctx.user);

    if (args.slug !== post.slug) {
      await ensureUniqueSlug(ctx.db, post.locale, args.slug, post._id);
    }

    const category = await ctx.db.get(args.categoryId);
    if (!category || category.deletedAt !== null) {
      throw new ConvexError("Category not found");
    }

    await ctx.db.patch(args.id, {
      slug: args.slug,
      title: args.title,
      summary: args.summary,
      contentMarkdown: args.contentMarkdown,
      contentBlocks: args.contentBlocks,
      coverImageKey: args.coverImageKey,
      coverImageAlt: args.coverImageAlt,
      categoryId: args.categoryId,
      seoTitle: args.seoTitle,
      seoDescription: args.seoDescription,
      readingMinutes: estimateReadingMinutes(args.contentMarkdown),
      updatedAt: Date.now(),
    });

    const existingLinks = await ctx.db
      .query("postTag")
      .withIndex("post", (q) => q.eq("postId", args.id))
      .collect();
    const existingTagIds = new Set(existingLinks.map((l) => l.tagId));
    const nextTagIds = new Set(dedupe(args.tagIds));

    for (const link of existingLinks) {
      if (!nextTagIds.has(link.tagId)) {
        await ctx.db.delete(link._id);
      }
    }
    for (const tagId of nextTagIds) {
      if (!existingTagIds.has(tagId)) {
        await ctx.db.insert("postTag", { postId: args.id, tagId });
      }
    }

    await logEvent(ctx, {
      action: "post.updated",
      resourceType: "post",
      resourceId: args.id,
    });
  },
});

export const setStatus = authorMutation({
  args: {
    id: v.id("post"),
    status: postStatusValidator,
  },
  handler: async (ctx, args) => {
    const post = await getPostOrThrow(ctx.db, args.id);
    assertCanEditPost(post, ctx.user);

    if (post.status === args.status) {
      return;
    }

    const now = Date.now();
    const publishedAt =
      args.status === "published"
        ? (post.publishedAt ?? now)
        : args.status === "draft"
          ? null
          : post.publishedAt;

    await ctx.db.patch(args.id, {
      status: args.status,
      publishedAt,
      updatedAt: now,
    });

    const action =
      args.status === "published"
        ? "post.published"
        : args.status === "archived"
          ? "post.archived"
          : "post.unpublished";

    await logEvent(ctx, {
      action,
      resourceType: "post",
      resourceId: args.id,
    });
  },
});

export const remove = authMutation({
  args: { id: v.id("post") },
  handler: async (ctx, args) => {
    const post = await getPostOrThrow(ctx.db, args.id);
    assertCanEditPost(post, ctx.user);

    await ctx.db.patch(args.id, {
      deletedAt: Date.now(),
      status: "archived",
      updatedAt: Date.now(),
    });

    await logEvent(ctx, {
      action: "post.deleted",
      resourceType: "post",
      resourceId: args.id,
    });
  },
});

function dedupe<T>(arr: T[]): T[] {
  return [...new Set(arr)];
}
