import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { useConvexAuth, useMutation, useQuery } from "convex/react";
import { useI18n } from "@/lib/i18n/provider";
import { api } from "../../convex/_generated/api";
import type { Id } from "../../convex/_generated/dataModel";

export function CommentThread({ postId }: { postId: Id<"post"> }) {
  const { messages, href } = useI18n();
  const { isAuthenticated, isLoading } = useConvexAuth();
  const comments = useQuery(api.comment.listForPost, { postId });

  return (
    <div className="flex flex-col gap-6">
      {!isLoading && !isAuthenticated ? (
        <p className="rounded-md border border-dashed border-border bg-muted/30 px-4 py-3 text-sm text-muted-foreground">
          <Link
            to={href("/login")}
            search={{ redirect: window.location.pathname }}
            className="font-medium text-foreground underline underline-offset-4"
          >
            {messages.comments.signInToComment}
          </Link>
        </p>
      ) : null}

      {isAuthenticated ? <CommentComposer postId={postId} parentId={null} /> : null}

      {comments === undefined ? (
        <p className="text-sm text-muted-foreground">{messages.common.loading}</p>
      ) : comments.length === 0 ? (
        <p className="text-sm text-muted-foreground">{messages.comments.empty}</p>
      ) : (
        <ol className="flex flex-col gap-6">
          {comments.map((c) => (
            <CommentItem
              key={c._id}
              comment={c}
              postId={postId}
              canReply={isAuthenticated}
            />
          ))}
        </ol>
      )}
    </div>
  );
}

type Comment = NonNullable<
  ReturnType<typeof useQuery<typeof api.comment.listForPost>>
>[number];

function CommentItem({
  comment,
  postId,
  canReply,
}: {
  comment: Comment;
  postId: Id<"post">;
  canReply: boolean;
}) {
  const { messages, locale } = useI18n();
  const [replying, setReplying] = useState(false);
  const formatted = formatRelative(comment.createdAt, locale);

  return (
    <li className="flex flex-col gap-2">
      <div className="flex items-baseline gap-2 text-sm">
        <span className="font-medium">{comment.author?.displayName ?? "—"}</span>
        <span className="text-xs text-muted-foreground">{formatted}</span>
        {comment.editedAt ? (
          <span className="text-xs text-muted-foreground">
            {messages.comments.edited}
          </span>
        ) : null}
      </div>
      <p className="whitespace-pre-wrap text-sm">{comment.body}</p>

      {canReply ? (
        <button
          type="button"
          onClick={() => setReplying((v) => !v)}
          className="w-fit text-xs text-muted-foreground hover:text-foreground"
        >
          {messages.comments.reply}
        </button>
      ) : null}

      {replying ? (
        <div className="ml-6 border-l border-border pl-4">
          <CommentComposer
            postId={postId}
            parentId={comment._id}
            onPosted={() => setReplying(false)}
            placeholder={messages.comments.replyTo(
              comment.author?.displayName ?? ""
            )}
          />
        </div>
      ) : null}

      {comment.replies.length > 0 ? (
        <ol className="ml-6 flex flex-col gap-3 border-l border-border pl-4">
          {comment.replies.map((reply) => (
            <li key={reply._id} className="flex flex-col gap-1">
              <div className="flex items-baseline gap-2 text-sm">
                <span className="font-medium">
                  {reply.author?.displayName ?? "—"}
                </span>
                <span className="text-xs text-muted-foreground">
                  {formatRelative(reply.createdAt, locale)}
                </span>
                {reply.editedAt ? (
                  <span className="text-xs text-muted-foreground">
                    {messages.comments.edited}
                  </span>
                ) : null}
              </div>
              <p className="whitespace-pre-wrap text-sm">{reply.body}</p>
            </li>
          ))}
        </ol>
      ) : null}
    </li>
  );
}

function CommentComposer({
  postId,
  parentId,
  onPosted,
  placeholder,
}: {
  postId: Id<"post">;
  parentId: Id<"comment"> | null;
  onPosted?: () => void;
  placeholder?: string;
}) {
  const { messages } = useI18n();
  const create = useMutation(api.comment.create);
  const [body, setBody] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!body.trim() || submitting) return;
    setSubmitting(true);
    setError(null);
    try {
      await create({ postId, parentCommentId: parentId, body });
      setBody("");
      onPosted?.();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-2">
      <textarea
        value={body}
        onChange={(e) => setBody(e.target.value)}
        placeholder={placeholder ?? messages.comments.placeholder}
        rows={3}
        className="resize-y rounded-md border border-border bg-background px-3 py-2 text-sm"
      />
      {error ? <p className="text-xs text-destructive">{error}</p> : null}
      <div className="flex justify-end">
        <button
          type="submit"
          disabled={submitting || !body.trim()}
          className="rounded-md bg-primary px-3 py-1.5 text-xs font-medium text-primary-foreground disabled:opacity-50"
        >
          {messages.comments.submit}
        </button>
      </div>
    </form>
  );
}

const RELATIVE_THRESHOLDS = [
  { unit: "year", seconds: 31_536_000 },
  { unit: "month", seconds: 2_592_000 },
  { unit: "week", seconds: 604_800 },
  { unit: "day", seconds: 86_400 },
  { unit: "hour", seconds: 3_600 },
  { unit: "minute", seconds: 60 },
] as const;

function formatRelative(timestamp: number, locale: string): string {
  const diffSeconds = Math.round((Date.now() - timestamp) / 1000);
  if (diffSeconds < 60) {
    return new Intl.RelativeTimeFormat(locale, { numeric: "auto" }).format(
      0,
      "second"
    );
  }
  for (const { unit, seconds } of RELATIVE_THRESHOLDS) {
    if (Math.abs(diffSeconds) >= seconds) {
      const value = -Math.round(diffSeconds / seconds);
      return new Intl.RelativeTimeFormat(locale, { numeric: "auto" }).format(
        value,
        unit
      );
    }
  }
  return new Intl.RelativeTimeFormat(locale, { numeric: "auto" }).format(
    -Math.round(diffSeconds),
    "second"
  );
}
