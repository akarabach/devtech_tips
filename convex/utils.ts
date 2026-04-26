import { mutation, query, action } from "./_generated/server";
import type { MutationCtx, QueryCtx, ActionCtx } from "./_generated/server";
import {
  customAction,
  customCtx,
  customMutation,
  customQuery,
} from "convex-helpers/server/customFunctions";
import { ConvexError } from "convex/values";
import { internal } from "./_generated/api";
import type { Doc, Id } from "./_generated/dataModel";

/**
 * Custom-injected app user, including derived helpers.
 */
export type AppUser = Doc<"user"> & {
  isAdmin: boolean;
  isAuthor: boolean;
};

function decorateUser(user: Doc<"user">): AppUser {
  return {
    ...user,
    isAdmin: user.role === "admin",
    isAuthor: user.role === "admin" || user.role === "author",
  };
}

export const authQuery = customQuery(
  query,
  customCtx(async (ctx): Promise<{ user: AppUser }> => {
    const user = await getAppUserOrThrow(ctx);
    return { user };
  })
);

export const authMutation = customMutation(
  mutation,
  customCtx(async (ctx): Promise<{ user: AppUser; userId: Id<"user"> }> => {
    const user = await getAppUserOrThrow(ctx);
    return { user, userId: user._id };
  })
);

/**
 * Mutation requiring `admin` role.
 */
export const adminMutation = customMutation(
  mutation,
  customCtx(async (ctx): Promise<{ user: AppUser; userId: Id<"user"> }> => {
    const user = await getAppUserOrThrow(ctx);
    if (!user.isAdmin) {
      throw new ConvexError("Only admins can perform this action");
    }
    return { user, userId: user._id };
  })
);

/**
 * Mutation requiring `author` or `admin` role.
 */
export const authorMutation = customMutation(
  mutation,
  customCtx(async (ctx): Promise<{ user: AppUser; userId: Id<"user"> }> => {
    const user = await getAppUserOrThrow(ctx);
    if (!user.isAuthor) {
      throw new ConvexError("Only authors or admins can perform this action");
    }
    return { user, userId: user._id };
  })
);

/**
 * Action wrapper that resolves the current user (used for R2 presign).
 */
export const authAction = customAction(
  action,
  customCtx(async (ctx): Promise<{ user: AppUser }> => {
    const authId = (await ctx.auth.getUserIdentity())?.subject;
    if (!authId) {
      throw new ConvexError("Must be logged in");
    }
    const user: Doc<"user"> | null = await ctx.runQuery(
      internal.user.getUserByAuthIdInternal,
      { authId }
    );
    if (!user) {
      throw new ConvexError("User not found");
    }
    return { user: decorateUser(user) };
  })
);

async function getAppUserOrThrow(
  ctx: QueryCtx | MutationCtx | ActionCtx
): Promise<AppUser> {
  const authId = (await ctx.auth.getUserIdentity())?.subject;

  if (!authId) {
    throw new ConvexError("Must be logged in");
  }

  const user: Doc<"user"> | null = await ctx.runQuery(
    internal.user.getUserByAuthIdInternal,
    { authId }
  );

  if (!user) {
    throw new ConvexError("User not found");
  }

  if (user.deletedAt !== null) {
    throw new ConvexError("Account is disabled");
  }

  return decorateUser(user);
}
