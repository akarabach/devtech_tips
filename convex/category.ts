import { ConvexError, v } from "convex/values";
import { internalMutation, query } from "./_generated/server";
import { adminMutation, authQuery } from "./utils";
import { logEvent } from "./audit";

const DEFAULT_SEED = [
  {
    slug: "frontend",
    name_ru: "Фронтенд",
    name_en: "Frontend",
    description_ru: "React, TypeScript, CSS, инструменты сборки.",
    description_en: "React, TypeScript, CSS, build tooling.",
  },
  {
    slug: "backend",
    name_ru: "Бэкенд",
    name_en: "Backend",
    description_ru: "API, базы данных, фоновая обработка.",
    description_en: "APIs, databases, background processing.",
  },
  {
    slug: "devops",
    name_ru: "DevOps",
    name_en: "DevOps",
    description_ru: "CI/CD, инфраструктура, наблюдаемость.",
    description_en: "CI/CD, infrastructure, observability.",
  },
  {
    slug: "ai",
    name_ru: "ИИ и LLM",
    name_en: "AI & LLMs",
    description_ru: "Языковые модели, агенты, эмбеддинги.",
    description_en: "Language models, agents, embeddings.",
  },
  {
    slug: "tooling",
    name_ru: "Инструменты",
    name_en: "Tooling",
    description_ru: "CLI, продуктивность, окружение разработчика.",
    description_en: "CLI, productivity, developer environment.",
  },
];

/**
 * Idempotent seed of starter categories. Run once with:
 *   bunx convex run category:seedDefaults
 */
export const seedDefaults = internalMutation({
  args: {},
  handler: async (ctx) => {
    const created: Array<string> = [];
    const skipped: Array<string> = [];
    const now = Date.now();

    for (const [index, item] of DEFAULT_SEED.entries()) {
      const existing = await ctx.db
        .query("category")
        .withIndex("slug", (q) => q.eq("slug", item.slug))
        .first();
      if (existing) {
        skipped.push(item.slug);
        continue;
      }
      await ctx.db.insert("category", {
        slug: item.slug,
        name_ru: item.name_ru,
        name_en: item.name_en,
        description_ru: item.description_ru,
        description_en: item.description_en,
        order: index + 1,
        deletedAt: null,
        createdAt: now,
      });
      created.push(item.slug);
    }

    return { created, skipped };
  },
});

/**
 * Public query — list active categories ordered by `order`.
 */
export const listPublic = query({
  args: {},
  handler: async (ctx) => {
    const categories = await ctx.db
      .query("category")
      .withIndex("order")
      .collect();

    return categories
      .filter((c) => c.deletedAt === null)
      .sort((a, b) => a.order - b.order);
  },
});

/**
 * Admin: same as listPublic but includes deleted.
 */
export const adminList = authQuery({
  args: {},
  handler: async (ctx) => {
    if (!ctx.user.isAuthor) {
      throw new ConvexError("Authors only");
    }
    return await ctx.db.query("category").withIndex("order").collect();
  },
});

export const getBySlug = query({
  args: { slug: v.string() },
  handler: async (ctx, args) => {
    const category = await ctx.db
      .query("category")
      .withIndex("slug", (q) => q.eq("slug", args.slug))
      .first();
    if (!category || category.deletedAt !== null) {
      return null;
    }
    return category;
  },
});

export const create = adminMutation({
  args: {
    slug: v.string(),
    name_ru: v.string(),
    name_en: v.string(),
    description_ru: v.nullable(v.string()),
    description_en: v.nullable(v.string()),
    order: v.float64(),
  },
  handler: async (ctx, args) => {
    const existing = await ctx.db
      .query("category")
      .withIndex("slug", (q) => q.eq("slug", args.slug))
      .first();
    if (existing) {
      throw new ConvexError(`Category with slug "${args.slug}" already exists`);
    }

    const id = await ctx.db.insert("category", {
      slug: args.slug,
      name_ru: args.name_ru,
      name_en: args.name_en,
      description_ru: args.description_ru,
      description_en: args.description_en,
      order: args.order,
      deletedAt: null,
      createdAt: Date.now(),
    });

    await logEvent(ctx, {
      action: "category.created",
      resourceType: "category",
      resourceId: id,
      metadata: JSON.stringify({ slug: args.slug }),
    });

    return id;
  },
});

export const update = adminMutation({
  args: {
    id: v.id("category"),
    slug: v.string(),
    name_ru: v.string(),
    name_en: v.string(),
    description_ru: v.nullable(v.string()),
    description_en: v.nullable(v.string()),
    order: v.float64(),
  },
  handler: async (ctx, args) => {
    const existing = await ctx.db.get(args.id);
    if (!existing || existing.deletedAt !== null) {
      throw new ConvexError("Category not found");
    }

    if (args.slug !== existing.slug) {
      const conflict = await ctx.db
        .query("category")
        .withIndex("slug", (q) => q.eq("slug", args.slug))
        .first();
      if (conflict && conflict._id !== args.id) {
        throw new ConvexError(
          `Category with slug "${args.slug}" already exists`
        );
      }
    }

    await ctx.db.patch(args.id, {
      slug: args.slug,
      name_ru: args.name_ru,
      name_en: args.name_en,
      description_ru: args.description_ru,
      description_en: args.description_en,
      order: args.order,
    });

    await logEvent(ctx, {
      action: "category.updated",
      resourceType: "category",
      resourceId: args.id,
    });
  },
});

export const remove = adminMutation({
  args: { id: v.id("category") },
  handler: async (ctx, args) => {
    const existing = await ctx.db.get(args.id);
    if (!existing || existing.deletedAt !== null) {
      throw new ConvexError("Category not found");
    }

    const usedBy = await ctx.db
      .query("post")
      .withIndex("category", (q) => q.eq("categoryId", args.id))
      .first();
    if (usedBy) {
      throw new ConvexError(
        "Cannot delete a category while posts still reference it"
      );
    }

    await ctx.db.patch(args.id, { deletedAt: Date.now() });

    await logEvent(ctx, {
      action: "category.deleted",
      resourceType: "category",
      resourceId: args.id,
    });
  },
});
