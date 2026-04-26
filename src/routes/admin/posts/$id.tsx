import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { useI18n } from "@/lib/i18n/provider";
import { PostForm } from "@/components/admin/post-form";
import { api } from "../../../../convex/_generated/api";
import type { Id } from "../../../../convex/_generated/dataModel";

export const Route = createFileRoute("/admin/posts/$id")({
  component: EditPostRoute,
});

function EditPostRoute() {
  const { messages, href } = useI18n();
  const params = Route.useParams();
  const postId = params.id as Id<"post">;
  const post = useQuery(api.post.adminGet, { id: postId });
  const translations = useQuery(
    api.translationGroup.listByGroup,
    post ? { translationGroupId: post.translationGroupId } : "skip"
  );
  const update = useMutation(api.post.update);
  const setStatus = useMutation(api.post.setStatus);
  const remove = useMutation(api.post.remove);
  const [submitting, setSubmitting] = useState(false);
  const [statusBusy, setStatusBusy] = useState(false);

  if (post === undefined) {
    return (
      <div className="p-8 text-sm text-muted-foreground">
        {messages.common.loading}
      </div>
    );
  }

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-5 p-8">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-headline text-2xl font-bold">{post.title}</h1>
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-full bg-secondary px-3 py-0.5 text-xs">
            {post.locale.toUpperCase()} / {post.status}
          </span>
          {post.status !== "published" ? (
            <button
              type="button"
              disabled={statusBusy}
              onClick={async () => {
                setStatusBusy(true);
                try {
                  await setStatus({ id: post._id, status: "published" });
                } finally {
                  setStatusBusy(false);
                }
              }}
              className="rounded-md bg-primary px-3 py-1 text-xs font-medium text-primary-foreground"
            >
              {messages.common.publish}
            </button>
          ) : (
            <button
              type="button"
              disabled={statusBusy}
              onClick={async () => {
                setStatusBusy(true);
                try {
                  await setStatus({ id: post._id, status: "draft" });
                } finally {
                  setStatusBusy(false);
                }
              }}
              className="rounded-md border border-border px-3 py-1 text-xs font-medium"
            >
              {messages.common.unpublish}
            </button>
          )}
          <button
            type="button"
            onClick={async () => {
              if (!confirm("Delete this post?")) return;
              await remove({ id: post._id });
              window.location.href = "/admin/posts";
            }}
            className="rounded-md border border-destructive px-3 py-1 text-xs text-destructive"
          >
            {messages.common.delete}
          </button>
        </div>
      </header>

      {post.status === "published" ? (
        <p className="text-sm text-muted-foreground">
          <a
            href={
              post.locale === "ru"
                ? `/posts/${post.slug}`
                : `/${post.locale}/posts/${post.slug}`
            }
            target="_blank"
            rel="noreferrer"
            className="underline underline-offset-4"
          >
            View live →
          </a>
        </p>
      ) : null}

      <section className="rounded-md border border-border bg-background p-4">
        <h2 className="text-sm font-medium">Translations</h2>
        <div className="mt-2 flex flex-wrap gap-2 text-sm">
          {(translations ?? []).map((t) => (
            <span
              key={t._id}
              className="rounded-full border border-border px-3 py-0.5"
            >
              {t.locale.toUpperCase()}: {t.title} ({t.status})
            </span>
          ))}
          {(translations ?? []).every((t) => t.locale !== "en") ? (
            <Link
              to="/admin/posts/new"
              search={{ groupId: post.translationGroupId }}
              className="rounded-full bg-primary px-3 py-0.5 text-primary-foreground"
            >
              + Add EN translation
            </Link>
          ) : null}
          {(translations ?? []).every((t) => t.locale !== "ru") ? (
            <Link
              to="/admin/posts/new"
              search={{ groupId: post.translationGroupId }}
              className="rounded-full bg-primary px-3 py-0.5 text-primary-foreground"
            >
              + Add RU translation
            </Link>
          ) : null}
        </div>
      </section>

      <PostForm
        initial={{
          locale: post.locale,
          translationGroupId: post.translationGroupId,
          slug: post.slug,
          title: post.title,
          summary: post.summary ?? "",
          contentMarkdown: post.contentMarkdown,
          contentBlocks: post.contentBlocks ?? "",
          coverImageKey: post.coverImageKey,
          coverImageAlt: post.coverImageAlt ?? "",
          categoryId: post.categoryId,
          tagIds: post.tagIds,
          seoTitle: post.seoTitle ?? "",
          seoDescription: post.seoDescription ?? "",
        }}
        submitting={submitting}
        submitLabel={messages.common.save}
        onSubmit={async (value) => {
          setSubmitting(true);
          try {
            await update({
              id: post._id,
              slug: value.slug,
              title: value.title,
              summary: value.summary || null,
              contentMarkdown: value.contentMarkdown,
              contentBlocks: value.contentBlocks || null,
              coverImageKey: value.coverImageKey,
              coverImageAlt: value.coverImageAlt || null,
              categoryId: value.categoryId!,
              tagIds: value.tagIds,
              seoTitle: value.seoTitle || null,
              seoDescription: value.seoDescription || null,
            });
          } finally {
            setSubmitting(false);
          }
        }}
      />

      <p className="text-xs text-muted-foreground">
        ← <Link to={href("/admin/posts")} className="underline underline-offset-4">{messages.admin.posts}</Link>
      </p>
    </div>
  );
}
