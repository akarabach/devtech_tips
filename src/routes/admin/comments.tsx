import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { useI18n } from "@/lib/i18n/provider";
import { api } from "../../../convex/_generated/api";

const STATUSES = ["visible", "hidden", "deleted"] as const;
type StatusFilter = (typeof STATUSES)[number] | "all";

export const Route = createFileRoute("/admin/comments")({
  component: AdminComments,
});

function AdminComments() {
  const { messages } = useI18n();
  const [filter, setFilter] = useState<StatusFilter>("visible");
  const comments = useQuery(api.comment.adminList, {
    status: filter === "all" ? null : filter,
  });
  const moderate = useMutation(api.comment.moderate);

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-5 p-8">
      <header className="flex items-center justify-between">
        <h1 className="font-headline text-2xl font-bold">
          {messages.admin.comments}
        </h1>
        <div className="flex items-center gap-1 text-sm">
          {(["all", ...STATUSES] as const).map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setFilter(s)}
              className={
                "rounded-md px-3 py-1 " +
                (filter === s
                  ? "bg-secondary text-foreground"
                  : "text-muted-foreground hover:bg-secondary/60")
              }
            >
              {s}
            </button>
          ))}
        </div>
      </header>

      <ul className="flex flex-col gap-3">
        {(comments ?? []).map((c) => (
          <li
            key={c._id}
            className="flex flex-col gap-2 rounded-md border border-border bg-background p-4"
          >
            <header className="flex items-center justify-between text-sm text-muted-foreground">
              <span>
                <span className="font-medium text-foreground">
                  {c.author?.displayName ?? c.author?.email ?? "—"}
                </span>{" "}
                · {c.post?.title ?? "—"} · {c.status}
              </span>
              <time>{new Date(c.createdAt).toLocaleString()}</time>
            </header>
            <p className="whitespace-pre-wrap text-sm">{c.body}</p>
            <footer className="flex gap-2 text-xs">
              {c.status !== "hidden" ? (
                <button
                  type="button"
                  onClick={() => moderate({ id: c._id, action: "hide" })}
                  className="rounded-md border border-border px-2 py-0.5"
                >
                  Hide
                </button>
              ) : null}
              {c.status === "hidden" ? (
                <button
                  type="button"
                  onClick={() => moderate({ id: c._id, action: "unhide" })}
                  className="rounded-md border border-border px-2 py-0.5"
                >
                  Unhide
                </button>
              ) : null}
              {c.status !== "deleted" ? (
                <button
                  type="button"
                  onClick={() => moderate({ id: c._id, action: "delete" })}
                  className="rounded-md border border-destructive px-2 py-0.5 text-destructive"
                >
                  Delete
                </button>
              ) : null}
            </footer>
          </li>
        ))}
      </ul>
    </div>
  );
}
