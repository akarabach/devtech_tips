import { ConvexError, v } from "convex/values";
import { internalMutation, internalQuery } from "./_generated/server";
import { authMutation, adminMutation, authQuery } from "./utils";
import { logEvent } from "./audit";
import { roleValidator, localeValidator } from "./schema";

export const getUserByAuthIdInternal = internalQuery({
  args: { authId: v.string() },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("user")
      .withIndex("auth_id", (q) => q.eq("authId", args.authId))
      .first();
  },
});

export const getUserByEmailInternal = internalQuery({
  args: { email: v.string() },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("user")
      .withIndex("email", (q) => q.eq("email", args.email))
      .first();
  },
});

export const getCurrentUserInternal = internalQuery({
  args: {},
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();

    if (!identity) {
      return null;
    }

    return await ctx.db
      .query("user")
      .withIndex("auth_id", (q) => q.eq("authId", identity.subject))
      .first();
  },
});

/**
 * Returns the current authenticated user (or null if not signed in).
 * Used by the client to render role-gated UI.
 */
export const getCurrentUser = authQuery({
  args: {},
  handler: async (ctx) => {
    return ctx.user;
  },
});

/**
 * Updates the signed-in user's preferred locale.
 */
export const updateMyLocale = authMutation({
  args: { locale: localeValidator },
  handler: async (ctx, args) => {
    await ctx.db.patch(ctx.user._id, { locale: args.locale });
  },
});

/**
 * Updates the signed-in user's profile (display name + bio).
 */
export const updateMyProfile = authMutation({
  args: {
    displayName: v.nullable(v.string()),
    bio: v.nullable(v.string()),
  },
  handler: async (ctx, args) => {
    await ctx.db.patch(ctx.user._id, {
      displayName: args.displayName,
      bio: args.bio,
    });
  },
});

/**
 * Admin-only listing of users.
 */
export const adminListUsers = authQuery({
  args: { role: v.nullable(roleValidator) },
  handler: async (ctx, args) => {
    if (!ctx.user.isAdmin) {
      throw new ConvexError("Admins only");
    }

    const users =
      args.role === null
        ? await ctx.db.query("user").collect()
        : await ctx.db
            .query("user")
            .withIndex("role", (q) => q.eq("role", args.role!))
            .collect();

    return users
      .filter((u) => u.deletedAt === null)
      .sort((a, b) => b.createdAt - a.createdAt);
  },
});

/**
 * Admin-only role change.
 */
export const setUserRole = adminMutation({
  args: {
    userId: v.id("user"),
    role: roleValidator,
  },
  handler: async (ctx, args) => {
    const target = await ctx.db.get(args.userId);
    if (!target || target.deletedAt !== null) {
      throw new ConvexError("User not found");
    }

    await ctx.db.patch(args.userId, { role: args.role });

    await logEvent(ctx, {
      action: "user.role_changed",
      resourceType: "user",
      resourceId: args.userId,
      metadata: JSON.stringify({
        previousRole: target.role,
        newRole: args.role,
      }),
    });
  },
});

/**
 * Bootstrap helper for the very first admin. Run via:
 *   bunx convex run user:promoteToAdmin '{"email":"you@example.com"}'
 * Idempotent.
 */
export const promoteToAdmin = internalMutation({
  args: { email: v.string() },
  handler: async (ctx, args) => {
    const user = await ctx.db
      .query("user")
      .withIndex("email", (q) => q.eq("email", args.email))
      .first();

    if (!user) {
      throw new ConvexError(
        `No user found with email ${args.email}. Sign in first, then re-run.`
      );
    }

    if (user.role === "admin") {
      return { alreadyAdmin: true, userId: user._id };
    }

    await ctx.db.patch(user._id, { role: "admin" });
    return { alreadyAdmin: false, userId: user._id };
  },
});
