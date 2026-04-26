import { Link } from "@tanstack/react-router";
import { useI18n } from "@/lib/i18n/provider";
import { PostCard } from "@/components/post-card";

type CategoryPreview = {
  _id: string;
  slug: string;
  name_ru: string;
  name_en: string;
  posts: Array<Parameters<typeof PostCard>[0]["post"]>;
};

type HomeData = {
  featured: Array<Parameters<typeof PostCard>[0]["post"]>;
  recent: Array<Parameters<typeof PostCard>[0]["post"]>;
  categories: Array<CategoryPreview>;
};

export function HomePage({ data }: { data: HomeData }) {
  const { locale, messages, href } = useI18n();

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-12 px-4 py-10">
      <section className="flex flex-col gap-4">
        <p className="text-sm font-medium uppercase tracking-wider text-muted-foreground">
          {messages.common.appName}
        </p>
        <h1 className="font-headline text-4xl font-bold leading-tight md:text-5xl">
          {messages.home.heroTitle}
        </h1>
        <p className="max-w-2xl text-muted-foreground">
          {messages.home.heroSubtitle}
        </p>
      </section>

      {data.featured.length > 0 ? (
        <section className="flex flex-col gap-5">
          <h2 className="font-headline text-2xl font-semibold">
            {messages.home.featuredHeading}
          </h2>
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {data.featured.map((post) => (
              <PostCard key={post.slug} post={post} />
            ))}
          </div>
        </section>
      ) : null}

      {data.recent.length > 0 ? (
        <section className="flex flex-col gap-5">
          <h2 className="font-headline text-2xl font-semibold">
            {messages.home.recentHeading}
          </h2>
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {data.recent.map((post) => (
              <PostCard key={post.slug} post={post} />
            ))}
          </div>
        </section>
      ) : null}

      <section className="flex flex-col gap-5">
        <h2 className="font-headline text-2xl font-semibold">
          {messages.home.categoriesHeading}
        </h2>
        <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-3">
          {data.categories.map((category) => (
            <Link
              key={category._id}
              to={href(`/categories/${category.slug}`)}
              className="flex items-center justify-between rounded-md border border-border bg-card p-4 transition hover:border-foreground/30"
            >
              <span className="font-medium">
                {locale === "en" ? category.name_en : category.name_ru}
              </span>
              <span className="text-sm text-muted-foreground">
                {category.posts.length}
              </span>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
