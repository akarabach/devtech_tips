import { ConvexError, type Infer, v } from "convex/values";
import type { Id } from "./_generated/dataModel";
import type { MutationCtx } from "./_generated/server";
import { authQuery } from "./utils";
import { auditActionValidator } from "./schema";

export type AuditAction = Infer<typeof auditActionValidator>;

type LogEventArgs = {
  action: AuditAction;
  resourceType: string;
  resourceId: string;
  metadata?: string | null;
};

/**
 * Internal helper called inside mutations to record audit events.
 * The actor is taken from the calling mutation's `ctx.user` if present.
 */
export async function logEvent(
  ctx: MutationCtx & { user?: { _id: Id<"user"> } },
  args: LogEventArgs
) {
  const actorUserId = ctx.user?._id ?? null;

  await ctx.db.insert("auditEvent", {
    actorUserId,
    action: args.action,
    resourceType: args.resourceType,
    resourceId: args.resourceId,
    metadata: args.metadata ?? null,
    createdAt: Date.now(),
  });
}

/**
 * Admin-only listing of recent audit events with hydrated actor details.
 */
export const listRecentEvents = authQuery({
  args: { limit: v.nullable(v.float64()) },
  handler: async (ctx, args) => {
    if (!ctx.user.isAdmin) {
      throw new ConvexError("Admins only");
    }

    const cap = Math.min(Math.max(args.limit ?? 100, 1), 500);

    const events = await ctx.db.query("auditEvent").order("desc").take(cap);

    const actorIds = dedupeIds(
      events.flatMap((event) =>
        event.actorUserId ? [event.actorUserId] : []
      )
    );

    const actors = await Promise.all(actorIds.map((id) => ctx.db.get(id)));
    const actorById = new Map(
      actors.filter(Boolean).map((actor) => [actor!._id, actor!])
    );

    return events.map((event) => {
      const actor = event.actorUserId
        ? actorById.get(event.actorUserId)
        : null;

      return {
        _id: event._id,
        action: event.action,
        resourceType: event.resourceType,
        resourceId: event.resourceId,
        metadata: event.metadata,
        createdAt: event.createdAt,
        actor: actor
          ? {
              _id: actor._id,
              displayName: actor.displayName,
              email: actor.email,
            }
          : null,
      };
    });
  },
});

function dedupeIds<T extends string>(ids: T[]): T[] {
  return [...new Set(ids)];
}
