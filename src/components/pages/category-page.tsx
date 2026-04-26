import { useI18n } from "@/lib/i18n/provider";
import { PostCard } from "@/components/post-card";

type CategoryData = {
  category: {
    slug: string;
    name_ru: string;
    name_en: string;
    description_ru: string | null;
    description_en: string | null;
  } | null;
  posts: Array<Parameters<typeof PostCard>[0]["post"]>;
};

export function CategoryPage({ data }: { data: CategoryData }) {
  const { locale, messages } = useI18n();

  if (!data.category) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center">
        <h1 className="font-headline text-2xl font-semibold">
          {messages.errors.notFound}
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          {messages.errors.notFoundDescription}
        </p>
      </div>
    );
  }

  const name =
    locale === "en" ? data.category.name_en : data.category.name_ru;
  const description =
    locale === "en"
      ? data.category.description_en
      : data.category.description_ru;

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-8 px-4 py-10">
      <header className="flex flex-col gap-2">
        <p className="text-sm font-medium uppercase tracking-wider text-muted-foreground">
          {messages.nav.categories}
        </p>
        <h1 className="font-headline text-3xl font-bold">{name}</h1>
        {description ? (
          <p className="max-w-2xl text-muted-foreground">{description}</p>
        ) : null}
      </header>

      {data.posts.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          {messages.comments.empty}
        </p>
      ) : (
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {data.posts.map((post) => (
            <PostCard
              key={post.slug}
              post={{
                ...post,
                category: {
                  slug: data.category!.slug,
                  name_ru: data.category!.name_ru,
                  name_en: data.category!.name_en,
                },
              }}
            />
          ))}
        </div>
      )}
    </div>
  );
}
