import { Link } from "@tanstack/react-router";
import { useI18n } from "@/lib/i18n/provider";

type Category = {
  _id: string;
  slug: string;
  name_ru: string;
  name_en: string;
  description_ru: string | null;
  description_en: string | null;
};

export function CategoriesIndexPage({ data }: { data: Array<Category> }) {
  const { locale, messages, href } = useI18n();

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-6 px-4 py-10">
      <header className="flex flex-col gap-2">
        <p className="text-sm font-medium uppercase tracking-wider text-muted-foreground">
          {messages.nav.categories}
        </p>
        <h1 className="font-headline text-3xl font-bold">
          {messages.nav.categories}
        </h1>
      </header>

      <ul className="grid gap-3 sm:grid-cols-2">
        {data.map((c) => {
          const name = locale === "en" ? c.name_en : c.name_ru;
          const desc = locale === "en" ? c.description_en : c.description_ru;
          return (
            <li key={c._id}>
              <Link
                to={href(`/categories/${c.slug}`)}
                className="flex flex-col gap-1 rounded-md border border-border bg-card p-4 transition hover:border-foreground/30"
              >
                <span className="font-medium">{name}</span>
                {desc ? (
                  <span className="line-clamp-2 text-sm text-muted-foreground">
                    {desc}
                  </span>
                ) : null}
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
