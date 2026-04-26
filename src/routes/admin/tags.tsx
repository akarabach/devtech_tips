import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { useI18n } from "@/lib/i18n/provider";
import { api } from "../../../convex/_generated/api";

export const Route = createFileRoute("/admin/tags")({
  component: AdminTags,
});

function AdminTags() {
  const { messages } = useI18n();
  const items = useQuery(api.tag.adminList, {});
  const create = useMutation(api.tag.create);
  const remove = useMutation(api.tag.remove);
  const [slug, setSlug] = useState("");
  const [nameRu, setNameRu] = useState("");
  const [nameEn, setNameEn] = useState("");
  const [error, setError] = useState<string | null>(null);

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6 p-8">
      <h1 className="font-headline text-2xl font-bold">{messages.admin.tags}</h1>

      <form
        onSubmit={async (e) => {
          e.preventDefault();
          setError(null);
          try {
            await create({ slug, name_ru: nameRu, name_en: nameEn });
            setSlug("");
            setNameRu("");
            setNameEn("");
          } catch (err) {
            setError((err as Error).message);
          }
        }}
        className="grid gap-2 rounded-md border border-border bg-background p-4 md:grid-cols-[1fr_1fr_1fr_auto]"
      >
        <input
          required
          placeholder="slug"
          value={slug}
          onChange={(e) => setSlug(e.target.value)}
          className="rounded-md border border-border bg-background px-3 py-2 text-sm"
        />
        <input
          required
          placeholder="RU"
          value={nameRu}
          onChange={(e) => setNameRu(e.target.value)}
          className="rounded-md border border-border bg-background px-3 py-2 text-sm"
        />
        <input
          required
          placeholder="EN"
          value={nameEn}
          onChange={(e) => setNameEn(e.target.value)}
          className="rounded-md border border-border bg-background px-3 py-2 text-sm"
        />
        <button
          type="submit"
          className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground"
        >
          {messages.common.create}
        </button>
        {error ? <p className="md:col-span-4 text-sm text-destructive">{error}</p> : null}
      </form>

      <ul className="flex flex-wrap gap-2">
        {(items ?? [])
          .filter((t) => t.deletedAt === null)
          .map((t) => (
            <li
              key={t._id}
              className="inline-flex items-center gap-2 rounded-full border border-border bg-background px-3 py-1 text-xs"
            >
              <span>#{t.name_ru}</span>
              <button
                type="button"
                onClick={async () => {
                  if (!confirm("Delete tag?")) return;
                  await remove({ id: t._id });
                }}
                className="text-destructive"
              >
                ×
              </button>
            </li>
          ))}
      </ul>
    </div>
  );
}
