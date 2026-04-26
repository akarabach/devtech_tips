import { ConvexError } from "convex/values";
import type { Doc, Id } from "./_generated/dataModel";
import type { QueryCtx } from "./_generated/server";
import type { AppUser } from "./utils";

/**
 * Loads a post by ID, throws if missing or soft-deleted.
 */
export async function getPostOrThrow(
  db: QueryCtx["db"],
  postId: Id<"post">
): Promise<Doc<"post">> {
  const post = await db.get(postId);
  if (!post || post.deletedAt !== null) {
    throw new ConvexError("Post not found");
  }
  return post;
}

/**
 * Throws if the user can't edit the post.
 * Admins may edit any post; authors may edit their own posts only.
 */
export function assertCanEditPost(post: Doc<"post">, user: AppUser): void {
  if (user.isAdmin) return;
  if (user.isAuthor && post.authorUserId === user._id) return;
  throw new ConvexError("You don't have permission to edit this post");
}

/**
 * Throws if the user can't publish the post.
 * Same rule as edit, but isolated so we can tighten later
 * (e.g. require admin approval).
 */
export function assertCanPublish(post: Doc<"post">, user: AppUser): void {
  assertCanEditPost(post, user);
}
