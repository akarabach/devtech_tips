import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { useI18n } from "@/lib/i18n/provider";
import { api } from "../../../convex/_generated/api";

export const Route = createFileRoute("/admin/categories")({
  component: AdminCategories,
});

function AdminCategories() {
  const { messages } = useI18n();
  const items = useQuery(api.category.adminList, {});
  const create = useMutation(api.category.create);
  const remove = useMutation(api.category.remove);
  const [slug, setSlug] = useState("");
  const [nameRu, setNameRu] = useState("");
  const [nameEn, setNameEn] = useState("");
  const [error, setError] = useState<string | null>(null);

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6 p-8">
      <h1 className="font-headline text-2xl font-bold">
        {messages.admin.categories}
      </h1>

      <form
        onSubmit={async (e) => {
          e.preventDefault();
          setError(null);
          try {
            await create({
              slug,
              name_ru: nameRu,
              name_en: nameEn,
              description_ru: null,
              description_en: null,
              order: (items?.length ?? 0) + 1,
            });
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
          placeholder="Имя (RU)"
          value={nameRu}
          onChange={(e) => setNameRu(e.target.value)}
          className="rounded-md border border-border bg-background px-3 py-2 text-sm"
        />
        <input
          required
          placeholder="Name (EN)"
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

      <ul className="flex flex-col gap-2">
        {(items ?? [])
          .filter((c) => c.deletedAt === null)
          .map((c) => (
            <li
              key={c._id}
              className="flex items-center justify-between rounded-md border border-border bg-background px-4 py-2 text-sm"
            >
              <span>
                <span className="font-medium">{c.name_ru}</span>{" "}
                <span className="text-muted-foreground">/ {c.name_en} · {c.slug}</span>
              </span>
              <button
                type="button"
                onClick={async () => {
                  if (!confirm("Delete category?")) return;
                  try {
                    await remove({ id: c._id });
                  } catch (err) {
                    alert((err as Error).message);
                  }
                }}
                className="text-destructive underline-offset-4 hover:underline"
              >
                {messages.common.delete}
              </button>
            </li>
          ))}
      </ul>
    </div>
  );
}
