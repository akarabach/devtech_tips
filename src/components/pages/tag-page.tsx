import { useI18n } from "@/lib/i18n/provider";
import { PostCard } from "@/components/post-card";

type TagData = {
  tag: {
    slug: string;
    name_ru: string;
    name_en: string;
  } | null;
  posts: Array<Parameters<typeof PostCard>[0]["post"]>;
};

export function TagPage({ data }: { data: TagData }) {
  const { locale, messages } = useI18n();

  if (!data.tag) {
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

  const name = locale === "en" ? data.tag.name_en : data.tag.name_ru;

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-8 px-4 py-10">
      <header className="flex flex-col gap-2">
        <p className="text-sm font-medium uppercase tracking-wider text-muted-foreground">
          {messages.nav.tags}
        </p>
        <h1 className="font-headline text-3xl font-bold">#{name}</h1>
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
                category: post.category ?? null,
              }}
            />
          ))}
        </div>
      )}
    </div>
  );
}
