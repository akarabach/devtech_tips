import { ConvexError, v } from "convex/values";
import { query } from "./_generated/server";
import { adminMutation, authMutation, authQuery } from "./utils";
import { logEvent } from "./audit";
import { commentStatusValidator } from "./schema";
import {
  assertCanEditOwnComment,
  assertCanModerateComment,
  getCommentOrThrow,
} from "./commentAccess";
import type { Doc, Id } from "./_generated/dataModel";
import type { QueryCtx } from "./_generated/server";

const MAX_BODY_LENGTH = 4000;

function validateBody(body: string): string {
  const trimmed = body.trim();
  if (trimmed.length === 0) {
    throw new ConvexError("Comment cannot be empty");
  }
  if (trimmed.length > MAX_BODY_LENGTH) {
    throw new ConvexError(
      `Comment is too long (max ${MAX_BODY_LENGTH} characters)`
    );
  }
  return trimmed;
}

async function loadAuthorMap(
  db: QueryCtx["db"],
  comments: Array<Doc<"comment">>
) {
  const ids = [...new Set(comments.map((c) => c.authorUserId))];
  const authors = await Promise.all(ids.map((id) => db.get(id)));
  return new Map(authors.filter(Boolean).map((u) => [u!._id, u!]));
}

/**
 * Public comment list for a single post.
 * Returns visible top-level comments + their visible 1-level replies.
 */
export const listForPost = query({
  args: { postId: v.id("post") },
  handler: async (ctx, args) => {
    const visible = await ctx.db
      .query("comment")
      .withIndex("post_status", (q) =>
        q.eq("postId", args.postId).eq("status", "visible")
      )
      .collect();

    const sorted = visible.sort((a, b) => a.createdAt - b.createdAt);
    const authorMap = await loadAuthorMap(ctx.db, sorted);

    const tops = sorted.filter((c) => c.parentCommentId === null);
    const replies = sorted.filter((c) => c.parentCommentId !== null);

    return tops.map((top) => ({
      _id: top._id,
      body: top.body,
      createdAt: top.createdAt,
      editedAt: top.editedAt,
      author: authorMap.get(top.authorUserId)
        ? {
            _id: top.authorUserId,
            displayName: authorMap.get(top.authorUserId)!.displayName,
            profileImage: authorMap.get(top.authorUserId)!.profileImage,
          }
        : null,
      replies: replies
        .filter((r) => r.parentCommentId === top._id)
        .map((r) => ({
          _id: r._id,
          body: r.body,
          createdAt: r.createdAt,
          editedAt: r.editedAt,
          author: authorMap.get(r.authorUserId)
            ? {
                _id: r.authorUserId,
                displayName: authorMap.get(r.authorUserId)!.displayName,
                profileImage: authorMap.get(r.authorUserId)!.profileImage,
              }
            : null,
        })),
    }));
  },
});

/**
 * Authenticated user posts a comment or 1-level reply.
 */
export const create = authMutation({
  args: {
    postId: v.id("post"),
    parentCommentId: v.nullable(v.id("comment")),
    body: v.string(),
  },
  handler: async (ctx, args) => {
    const post = await ctx.db.get(args.postId);
    if (!post || post.deletedAt !== null || post.status !== "published") {
      throw new ConvexError("Post not available for comments");
    }

    if (args.parentCommentId !== null) {
      const parent = await getCommentOrThrow(ctx.db, args.parentCommentId);
      if (parent.postId !== args.postId) {
        throw new ConvexError("Parent comment belongs to a different post");
      }
      if (parent.parentCommentId !== null) {
        throw new ConvexError("Replies can only nest one level deep");
      }
      if (parent.status !== "visible") {
        throw new ConvexError("Cannot reply to a hidden or deleted comment");
      }
    }

    const body = validateBody(args.body);

    const id = await ctx.db.insert("comment", {
      postId: args.postId,
      authorUserId: ctx.user._id,
      parentCommentId: args.parentCommentId,
      body,
      status: "visible",
      editedAt: null,
      deletedAt: null,
      createdAt: Date.now(),
    });

    await logEvent(ctx, {
      action: "comment.created",
      resourceType: "comment",
      resourceId: id,
      metadata: JSON.stringify({
        postId: args.postId,
        parentCommentId: args.parentCommentId,
      }),
    });

    return id;
  },
});

/**
 * Edit own comment body. Records `editedAt`.
 */
export const editOwn = authMutation({
  args: {
    id: v.id("comment"),
    body: v.string(),
  },
  handler: async (ctx, args) => {
    const comment = await getCommentOrThrow(ctx.db, args.id);
    assertCanEditOwnComment(comment, ctx.user);

    const body = validateBody(args.body);
    await ctx.db.patch(args.id, {
      body,
      editedAt: Date.now(),
    });
  },
});

/**
 * Author deletes own comment (soft delete).
 */
export const deleteOwn = authMutation({
  args: { id: v.id("comment") },
  handler: async (ctx, args) => {
    const comment = await getCommentOrThrow(ctx.db, args.id);
    assertCanEditOwnComment(comment, ctx.user);

    await ctx.db.patch(args.id, {
      status: "deleted",
      deletedAt: Date.now(),
    });

    await logEvent(ctx, {
      action: "comment.deleted",
      resourceType: "comment",
      resourceId: args.id,
    });
  },
});

/**
 * Admin moderation listing — most recent comments across all posts.
 */
export const adminList = authQuery({
  args: { status: v.nullable(commentStatusValidator) },
  handler: async (ctx, args) => {
    if (!ctx.user.isAdmin) {
      throw new ConvexError("Admins only");
    }

    const all = await ctx.db.query("comment").order("desc").take(200);
    const filtered =
      args.status === null
        ? all
        : all.filter((c) => c.status === args.status);

    const authorIds = [...new Set(filtered.map((c) => c.authorUserId))];
    const postIds = [...new Set(filtered.map((c) => c.postId))];

    const [authors, posts] = await Promise.all([
      Promise.all(authorIds.map((id) => ctx.db.get(id))),
      Promise.all(postIds.map((id) => ctx.db.get(id))),
    ]);
    const authorById = new Map<Id<"user">, Doc<"user">>(
      authors.filter(Boolean).map((u) => [u!._id, u!])
    );
    const postById = new Map<Id<"post">, Doc<"post">>(
      posts.filter(Boolean).map((p) => [p!._id, p!])
    );

    return filtered.map((c) => ({
      _id: c._id,
      body: c.body,
      status: c.status,
      createdAt: c.createdAt,
      editedAt: c.editedAt,
      author: authorById.get(c.authorUserId)
        ? {
            displayName: authorById.get(c.authorUserId)!.displayName,
            email: authorById.get(c.authorUserId)!.email,
          }
        : null,
      post: postById.get(c.postId)
        ? {
            _id: c.postId,
            slug: postById.get(c.postId)!.slug,
            locale: postById.get(c.postId)!.locale,
            title: postById.get(c.postId)!.title,
          }
        : null,
    }));
  },
});

/**
 * Admin moderation actions: hide, unhide, delete.
 */
export const moderate = adminMutation({
  args: {
    id: v.id("comment"),
    action: v.union(
      v.literal("hide"),
      v.literal("unhide"),
      v.literal("delete")
    ),
  },
  handler: async (ctx, args) => {
    const comment = await getCommentOrThrow(ctx.db, args.id);
    assertCanModerateComment(ctx.user);

    if (args.action === "hide") {
      await ctx.db.patch(args.id, { status: "hidden" });
      await logEvent(ctx, {
        action: "comment.hidden",
        resourceType: "comment",
        resourceId: args.id,
      });
      return;
    }

    if (args.action === "unhide") {
      if (comment.status === "deleted") {
        throw new ConvexError("Cannot unhide a deleted comment");
      }
      await ctx.db.patch(args.id, { status: "visible" });
      await logEvent(ctx, {
        action: "comment.unhidden",
        resourceType: "comment",
        resourceId: args.id,
      });
      return;
    }

    await ctx.db.patch(args.id, {
      status: "deleted",
      deletedAt: Date.now(),
    });
    await logEvent(ctx, {
      action: "comment.deleted",
      resourceType: "comment",
      resourceId: args.id,
    });
  },
});
