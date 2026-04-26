import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export const localeValidator = v.union(v.literal("ru"), v.literal("en"));
export type LocaleValue = "ru" | "en";

export const roleValidator = v.union(
  v.literal("admin"),
  v.literal("author"),
  v.literal("reader")
);

export const postStatusValidator = v.union(
  v.literal("draft"),
  v.literal("published"),
  v.literal("archived")
);

export const commentStatusValidator = v.union(
  v.literal("visible"),
  v.literal("hidden"),
  v.literal("deleted")
);

export const auditActionValidator = v.union(
  v.literal("post.created"),
  v.literal("post.updated"),
  v.literal("post.published"),
  v.literal("post.unpublished"),
  v.literal("post.archived"),
  v.literal("post.deleted"),
  v.literal("post.translation_added"),
  v.literal("category.created"),
  v.literal("category.updated"),
  v.literal("category.deleted"),
  v.literal("tag.created"),
  v.literal("tag.deleted"),
  v.literal("comment.created"),
  v.literal("comment.hidden"),
  v.literal("comment.unhidden"),
  v.literal("comment.deleted"),
  v.literal("user.role_changed"),
  v.literal("user.deleted"),
  v.literal("image.uploaded")
);

export default defineSchema({
  user: defineTable({
    authId: v.string(),
    email: v.nullable(v.string()),
    displayName: v.nullable(v.string()),
    profileImage: v.nullable(v.string()),
    bio: v.nullable(v.string()),
    locale: localeValidator,
    role: roleValidator,
    deletedAt: v.nullable(v.float64()),
    createdAt: v.float64(),
  })
    .index("auth_id", ["authId"])
    .index("email", ["email"])
    .index("role", ["role"]),

  category: defineTable({
    slug: v.string(),
    name_ru: v.string(),
    name_en: v.string(),
    description_ru: v.nullable(v.string()),
    description_en: v.nullable(v.string()),
    order: v.float64(),
    deletedAt: v.nullable(v.float64()),
    createdAt: v.float64(),
  })
    .index("slug", ["slug"])
    .index("order", ["order"]),

  tag: defineTable({
    slug: v.string(),
    name_ru: v.string(),
    name_en: v.string(),
    deletedAt: v.nullable(v.float64()),
    createdAt: v.float64(),
  }).index("slug", ["slug"]),

  post: defineTable({
    locale: localeValidator,
    translationGroupId: v.string(),
    slug: v.string(),
    title: v.string(),
    summary: v.nullable(v.string()),
    contentMarkdown: v.string(),
    contentBlocks: v.nullable(v.string()),
    coverImageKey: v.nullable(v.string()),
    coverImageAlt: v.nullable(v.string()),
    categoryId: v.id("category"),
    authorUserId: v.id("user"),
    status: postStatusValidator,
    publishedAt: v.nullable(v.float64()),
    readingMinutes: v.nullable(v.float64()),
    seoTitle: v.nullable(v.string()),
    seoDescription: v.nullable(v.string()),
    deletedAt: v.nullable(v.float64()),
    createdAt: v.float64(),
    updatedAt: v.float64(),
  })
    .index("locale_slug", ["locale", "slug"])
    .index("translation_group", ["translationGroupId"])
    .index("locale_status_published", ["locale", "status", "publishedAt"])
    .index("category", ["categoryId", "publishedAt"])
    .index("author", ["authorUserId"]),

  postTag: defineTable({
    postId: v.id("post"),
    tagId: v.id("tag"),
  })
    .index("post", ["postId"])
    .index("tag", ["tagId"])
    .index("post_tag", ["postId", "tagId"]),

  comment: defineTable({
    postId: v.id("post"),
    authorUserId: v.id("user"),
    parentCommentId: v.nullable(v.id("comment")),
    body: v.string(),
    status: commentStatusValidator,
    editedAt: v.nullable(v.float64()),
    deletedAt: v.nullable(v.float64()),
    createdAt: v.float64(),
  })
    .index("post_status", ["postId", "status", "createdAt"])
    .index("author", ["authorUserId"])
    .index("parent", ["parentCommentId"]),

  imageAsset: defineTable({
    key: v.string(),
    bucket: v.string(),
    contentType: v.string(),
    sizeBytes: v.nullable(v.float64()),
    width: v.nullable(v.float64()),
    height: v.nullable(v.float64()),
    uploadedByUserId: v.id("user"),
    createdAt: v.float64(),
  })
    .index("key", ["key"])
    .index("uploader", ["uploadedByUserId"]),

  auditEvent: defineTable({
    actorUserId: v.nullable(v.id("user")),
    action: auditActionValidator,
    resourceType: v.string(),
    resourceId: v.string(),
    metadata: v.nullable(v.string()),
    createdAt: v.float64(),
  })
    .index("resource", ["resourceType", "resourceId", "createdAt"])
    .index("actor", ["actorUserId", "createdAt"])
    .index("action", ["action", "createdAt"]),
});
