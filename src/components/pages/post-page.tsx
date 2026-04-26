import { Link } from "@tanstack/react-router";
import { Suspense } from "react";
import { useI18n } from "@/lib/i18n/provider";
import { MarkdownRenderer } from "@/lib/markdown";
import { publicUrlForKey } from "@/lib/r2";
import { CommentThread } from "@/components/comment-thread";
import type { Id } from "../../../convex/_generated/dataModel";

type Translation = {
  _id: string;
  locale: "ru" | "en";
  slug: string;
  title: string;
};

type PostData = {
  _id: Id<"post">;
  locale: "ru" | "en";
  slug: string;
  title: string;
  summary: string | null;
  contentMarkdown: string;
  coverImageKey: string | null;
  coverImageAlt: string | null;
  publishedAt: number | null;
  updatedAt: number;
  readingMinutes: number | null;
  author: {
    _id: string;
    displayName: string | null;
    profileImage: string | null;
    bio: string | null;
  } | null;
  category: {
    _id: string;
    slug: string;
    name_ru: string;
    name_en: string;
  } | null;
  tags: Array<{
    _id: string;
    slug: string;
    name_ru: string;
    name_en: string;
  }>;
  translations: Array<Translation>;
};

export function PostPage({ data }: { data: PostData }) {
  const { locale, messages, href } = useI18n();
  const cover = publicUrlForKey(data.coverImageKey);
  const categoryName = data.category
    ? locale === "en"
      ? data.category.name_en
      : data.category.name_ru
    : null;
  const formattedDate = data.publishedAt
    ? new Intl.DateTimeFormat(locale === "ru" ? "ru-RU" : "en-US", {
        year: "numeric",
        month: "long",
        day: "numeric",
      }).format(new Date(data.publishedAt))
    : null;

  const otherTranslations = data.translations.filter((t) => t.locale !== locale);

  return (
    <article className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-4 py-10">
      <header className="flex flex-col gap-3">
        {data.category ? (
          <Link
            to={href(`/categories/${data.category.slug}`)}
            className="w-fit text-xs font-medium uppercase tracking-wider text-muted-foreground hover:text-foreground"
          >
            {categoryName}
          </Link>
        ) : null}
        <h1 className="font-headline text-3xl font-bold leading-tight md:text-4xl">
          {data.title}
        </h1>
        <div className="flex flex-wrap items-center gap-3 text-sm text-muted-foreground">
          {data.author?.displayName ? (
            <span>
              {messages.post.by} {data.author.displayName}
            </span>
          ) : null}
          {formattedDate ? <span>· {messages.post.publishedOn(formattedDate)}</span> : null}
          {data.readingMinutes ? (
            <span>· {messages.home.minutesRead(data.readingMinutes)}</span>
          ) : null}
        </div>
      </header>

      {cover ? (
        <img
          src={cover}
          alt={data.coverImageAlt ?? data.title}
          className="aspect-[16/9] w-full rounded-lg object-cover"
        />
      ) : null}

      <Suspense
        fallback={
          <div className="text-sm text-muted-foreground">
            {messages.common.loading}
          </div>
        }
      >
        <MarkdownRenderer markdown={data.contentMarkdown} />
      </Suspense>

      {data.tags.length > 0 ? (
        <section className="flex flex-wrap items-center gap-2 border-t border-border pt-6">
          <span className="text-sm text-muted-foreground">
            {messages.post.tagsLabel}:
          </span>
          {data.tags.map((tag) => (
            <Link
              key={tag._id}
              to={href(`/tags/${tag.slug}`)}
              className="rounded-full border border-border px-3 py-0.5 text-xs hover:border-foreground/30"
            >
              {locale === "en" ? tag.name_en : tag.name_ru}
            </Link>
          ))}
        </section>
      ) : null}

      {otherTranslations.length > 0 ? (
        <section className="flex flex-wrap items-center gap-3 border-t border-border pt-6 text-sm">
          <span className="text-muted-foreground">
            {messages.post.translationsHeading}
          </span>
          {otherTranslations.map((t) => (
            <a
              key={t._id}
              href={
                t.locale === "ru"
                  ? `/posts/${t.slug}`
                  : `/${t.locale}/posts/${t.slug}`
              }
              className="underline underline-offset-4 hover:no-underline"
            >
              {t.locale.toUpperCase()} — {t.title}
            </a>
          ))}
        </section>
      ) : null}

      <section className="border-t border-border pt-8">
        <h2 className="mb-4 font-headline text-xl font-semibold">
          {messages.comments.heading}
        </h2>
        <Suspense
          fallback={
            <div className="text-sm text-muted-foreground">
              {messages.common.loading}
            </div>
          }
        >
          <CommentThread postId={data._id} />
        </Suspense>
      </section>
    </article>
  );
}
