import { ConvexError } from "convex/values";
import type { Doc, Id } from "./_generated/dataModel";
import type { QueryCtx } from "./_generated/server";
import type { AppUser } from "./utils";

export async function getCommentOrThrow(
  db: QueryCtx["db"],
  commentId: Id<"comment">
): Promise<Doc<"comment">> {
  const comment = await db.get(commentId);
  if (!comment) {
    throw new ConvexError("Comment not found");
  }
  return comment;
}

export function assertCanModerateComment(user: AppUser): void {
  if (!user.isAdmin) {
    throw new ConvexError("Only admins can moderate comments");
  }
}

export function assertCanEditOwnComment(
  comment: Doc<"comment">,
  user: AppUser
): void {
  if (user.isAdmin) return;
  if (comment.authorUserId === user._id) return;
  throw new ConvexError("You can only edit your own comments");
}
