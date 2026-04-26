import { ConvexError, v } from "convex/values";
import { query } from "./_generated/server";
import { adminMutation, authQuery } from "./utils";
import { logEvent } from "./audit";

export const listPublic = query({
  args: {},
  handler: async (ctx) => {
    const tags = await ctx.db.query("tag").collect();
    return tags
      .filter((t) => t.deletedAt === null)
      .sort((a, b) => a.name_en.localeCompare(b.name_en));
  },
});

export const adminList = authQuery({
  args: {},
  handler: async (ctx) => {
    if (!ctx.user.isAuthor) {
      throw new ConvexError("Authors only");
    }
    return await ctx.db.query("tag").collect();
  },
});

export const getBySlug = query({
  args: { slug: v.string() },
  handler: async (ctx, args) => {
    const tag = await ctx.db
      .query("tag")
      .withIndex("slug", (q) => q.eq("slug", args.slug))
      .first();
    if (!tag || tag.deletedAt !== null) {
      return null;
    }
    return tag;
  },
});

export const create = adminMutation({
  args: {
    slug: v.string(),
    name_ru: v.string(),
    name_en: v.string(),
  },
  handler: async (ctx, args) => {
    const existing = await ctx.db
      .query("tag")
      .withIndex("slug", (q) => q.eq("slug", args.slug))
      .first();
    if (existing) {
      throw new ConvexError(`Tag with slug "${args.slug}" already exists`);
    }

    const id = await ctx.db.insert("tag", {
      slug: args.slug,
      name_ru: args.name_ru,
      name_en: args.name_en,
      deletedAt: null,
      createdAt: Date.now(),
    });

    await logEvent(ctx, {
      action: "tag.created",
      resourceType: "tag",
      resourceId: id,
      metadata: JSON.stringify({ slug: args.slug }),
    });

    return id;
  },
});

export const remove = adminMutation({
  args: { id: v.id("tag") },
  handler: async (ctx, args) => {
    const existing = await ctx.db.get(args.id);
    if (!existing || existing.deletedAt !== null) {
      throw new ConvexError("Tag not found");
    }

    await ctx.db.patch(args.id, { deletedAt: Date.now() });

    const links = await ctx.db
      .query("postTag")
      .withIndex("tag", (q) => q.eq("tagId", args.id))
      .collect();
    for (const link of links) {
      await ctx.db.delete(link._id);
    }

    await logEvent(ctx, {
      action: "tag.deleted",
      resourceType: "tag",
      resourceId: args.id,
    });
  },
});
