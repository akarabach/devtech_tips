import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { useMutation } from "convex/react";
import { z } from "zod";
import { useI18n } from "@/lib/i18n/provider";
import { PostForm } from "@/components/admin/post-form";
import { api } from "../../../../convex/_generated/api";

const searchSchema = z.object({ groupId: z.string().optional() });

export const Route = createFileRoute("/admin/posts/new")({
  validateSearch: (s: Record<string, unknown>) => searchSchema.parse(s),
  component: NewPostRoute,
});

function NewPostRoute() {
  const { messages } = useI18n();
  const navigate = useNavigate();
  const search = Route.useSearch();
  const create = useMutation(api.post.create);
  const [submitting, setSubmitting] = useState(false);

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-5 p-8">
      <header>
        <h1 className="font-headline text-2xl font-bold">
          {messages.admin.newPost}
        </h1>
      </header>
      <PostForm
        initial={{
          locale: "ru",
          translationGroupId: search.groupId ?? null,
          slug: "",
          title: "",
          summary: "",
          contentMarkdown: "",
          contentBlocks: "",
          coverImageKey: null,
          coverImageAlt: "",
          categoryId: null,
          tagIds: [],
          seoTitle: "",
          seoDescription: "",
        }}
        submitting={submitting}
        submitLabel={messages.common.create}
        onSubmit={async (value) => {
          setSubmitting(true);
          try {
            const result = await create({
              locale: value.locale,
              translationGroupId: value.translationGroupId,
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
            await navigate({
              to: "/admin/posts/$id",
              params: { id: result.postId },
            });
          } finally {
            setSubmitting(false);
          }
        }}
      />
    </div>
  );
}
