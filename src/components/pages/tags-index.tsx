import { Link } from "@tanstack/react-router";
import { useI18n } from "@/lib/i18n/provider";

type Tag = {
  _id: string;
  slug: string;
  name_ru: string;
  name_en: string;
};

export function TagsIndexPage({ data }: { data: Array<Tag> }) {
  const { locale, messages, href } = useI18n();

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-6 px-4 py-10">
      <header className="flex flex-col gap-2">
        <p className="text-sm font-medium uppercase tracking-wider text-muted-foreground">
          {messages.nav.tags}
        </p>
        <h1 className="font-headline text-3xl font-bold">{messages.nav.tags}</h1>
      </header>

      <div className="flex flex-wrap gap-2">
        {data.map((t) => (
          <Link
            key={t._id}
            to={href(`/tags/${t.slug}`)}
            className="rounded-full border border-border bg-card px-3 py-1 text-sm transition hover:border-foreground/30"
          >
            #{locale === "en" ? t.name_en : t.name_ru}
          </Link>
        ))}
      </div>
    </div>
  );
}
