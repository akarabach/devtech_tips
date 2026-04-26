import { useMemo, useState } from "react";
import { useConvex, useQuery } from "convex/react";
import { useI18n } from "@/lib/i18n/provider";
import { BlocknoteEditor } from "@/components/editor/blocknote-editor";
import { uploadImage, publicUrlForKey } from "@/lib/r2";
import { api } from "../../../convex/_generated/api";
import type { Id } from "../../../convex/_generated/dataModel";

export type PostFormValue = {
  locale: "ru" | "en";
  translationGroupId: string | null;
  slug: string;
  title: string;
  summary: string;
  contentMarkdown: string;
  contentBlocks: string;
  coverImageKey: string | null;
  coverImageAlt: string;
  categoryId: Id<"category"> | null;
  tagIds: Array<Id<"tag">>;
  seoTitle: string;
  seoDescription: string;
};

export function PostForm({
  initial,
  submitting,
  submitLabel,
  onSubmit,
}: {
  initial: PostFormValue;
  submitting: boolean;
  submitLabel: string;
  onSubmit: (value: PostFormValue) => Promise<void>;
}) {
  const { messages } = useI18n();
  const convex = useConvex();
  const categories = useQuery(api.category.adminList, {});
  const tags = useQuery(api.tag.adminList, {});
  const [value, setValue] = useState<PostFormValue>(initial);
  const [error, setError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);

  const coverUrl = useMemo(
    () => publicUrlForKey(value.coverImageKey),
    [value.coverImageKey]
  );

  function patch<K extends keyof PostFormValue>(
    key: K,
    next: PostFormValue[K]
  ) {
    setValue((prev) => ({ ...prev, [key]: next }));
  }

  async function handleCoverUpload(file: File) {
    setUploading(true);
    setError(null);
    try {
      const result = await uploadImage({ convex, file, folder: "covers" });
      patch("coverImageKey", result.key);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setUploading(false);
    }
  }

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    if (!value.categoryId) {
      setError("Выберите категорию / Choose a category");
      return;
    }
    if (!value.title.trim() || !value.slug.trim()) {
      setError("Title and slug are required");
      return;
    }
    try {
      await onSubmit(value);
    } catch (err) {
      setError((err as Error).message);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-5">
      <div className="grid gap-3 md:grid-cols-2">
        <Field label="Locale">
          <select
            value={value.locale}
            onChange={(e) => patch("locale", e.target.value as "ru" | "en")}
            className="rounded-md border border-border bg-background px-3 py-2 text-sm"
          >
            <option value="ru">RU</option>
            <option value="en">EN</option>
          </select>
        </Field>
        <Field label="Status will be set on save (draft initially)">
          <span className="text-xs text-muted-foreground">
            Use the publish action after saving.
          </span>
        </Field>
      </div>

      <Field label="Title">
        <input
          type="text"
          required
          value={value.title}
          onChange={(e) => patch("title", e.target.value)}
          className="rounded-md border border-border bg-background px-3 py-2 text-sm"
        />
      </Field>

      <Field label="Slug">
        <input
          type="text"
          required
          value={value.slug}
          onChange={(e) => patch("slug", e.target.value)}
          className="rounded-md border border-border bg-background px-3 py-2 text-sm"
        />
      </Field>

      <Field label="Summary">
        <textarea
          rows={3}
          value={value.summary}
          onChange={(e) => patch("summary", e.target.value)}
          className="rounded-md border border-border bg-background px-3 py-2 text-sm"
        />
      </Field>

      <Field label="Cover image">
        <div className="flex flex-col gap-2">
          {coverUrl ? (
            <img
              src={coverUrl}
              alt="cover preview"
              className="aspect-[16/9] w-full max-w-md rounded-md object-cover"
            />
          ) : null}
          <input
            type="file"
            accept="image/*"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) void handleCoverUpload(file);
            }}
            className="text-sm"
            disabled={uploading}
          />
          {value.coverImageKey ? (
            <input
              type="text"
              value={value.coverImageAlt}
              onChange={(e) => patch("coverImageAlt", e.target.value)}
              placeholder="Alt text"
              className="rounded-md border border-border bg-background px-3 py-2 text-sm"
            />
          ) : null}
        </div>
      </Field>

      <Field label="Category">
        <select
          value={value.categoryId ?? ""}
          onChange={(e) =>
            patch("categoryId", (e.target.value || null) as Id<"category"> | null)
          }
          className="rounded-md border border-border bg-background px-3 py-2 text-sm"
        >
          <option value="">—</option>
          {(categories ?? [])
            .filter((c) => c.deletedAt === null)
            .map((c) => (
              <option key={c._id} value={c._id}>
                {c.name_ru} / {c.name_en}
              </option>
            ))}
        </select>
      </Field>

      <Field label="Tags">
        <div className="flex flex-wrap gap-2">
          {(tags ?? [])
            .filter((t) => t.deletedAt === null)
            .map((tag) => {
              const checked = value.tagIds.includes(tag._id);
              return (
                <label
                  key={tag._id}
                  className={
                    "flex cursor-pointer items-center gap-1 rounded-full border px-3 py-0.5 text-xs " +
                    (checked
                      ? "border-foreground bg-secondary"
                      : "border-border")
                  }
                >
                  <input
                    type="checkbox"
                    className="hidden"
                    checked={checked}
                    onChange={() => {
                      const next = checked
                        ? value.tagIds.filter((id) => id !== tag._id)
                        : [...value.tagIds, tag._id];
                      patch("tagIds", next);
                    }}
                  />
                  {tag.name_ru}
                </label>
              );
            })}
        </div>
      </Field>

      <Field label="Content (Markdown)">
        <BlocknoteEditor
          initialJson={value.contentBlocks}
          onChange={({ markdown, json }) => {
            setValue((prev) => ({
              ...prev,
              contentMarkdown: markdown,
              contentBlocks: json,
            }));
          }}
        />
      </Field>

      <details className="rounded-md border border-border bg-background p-4">
        <summary className="cursor-pointer text-sm font-medium">SEO</summary>
        <div className="mt-3 flex flex-col gap-3">
          <Field label="SEO title">
            <input
              type="text"
              value={value.seoTitle}
              onChange={(e) => patch("seoTitle", e.target.value)}
              className="rounded-md border border-border bg-background px-3 py-2 text-sm"
            />
          </Field>
          <Field label="SEO description">
            <textarea
              rows={2}
              value={value.seoDescription}
              onChange={(e) => patch("seoDescription", e.target.value)}
              className="rounded-md border border-border bg-background px-3 py-2 text-sm"
            />
          </Field>
        </div>
      </details>

      {error ? <p className="text-sm text-destructive">{error}</p> : null}

      <div className="flex gap-3">
        <button
          type="submit"
          disabled={submitting || uploading}
          className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground disabled:opacity-60"
        >
          {submitting ? messages.common.loading : submitLabel}
        </button>
      </div>
    </form>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="flex flex-col gap-1 text-sm">
      <span className="text-muted-foreground">{label}</span>
      {children}
    </label>
  );
}
