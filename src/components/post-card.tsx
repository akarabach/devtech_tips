import { Link } from "@tanstack/react-router";
import { useI18n } from "@/lib/i18n/provider";
import { publicUrlForKey } from "@/lib/r2";

type PostCardData = {
  slug: string;
  title: string;
  summary: string | null;
  coverImageKey: string | null;
  coverImageAlt: string | null;
  publishedAt: number | null;
  readingMinutes: number | null;
  category: {
    slug: string;
    name_ru: string;
    name_en: string;
  } | null;
  author: {
    displayName: string | null;
    profileImage: string | null;
  } | null;
};

export function PostCard({ post }: { post: PostCardData }) {
  const { locale, messages, href } = useI18n();
  const cover = publicUrlForKey(post.coverImageKey);
  const categoryName = post.category
    ? locale === "en"
      ? post.category.name_en
      : post.category.name_ru
    : null;

  return (
    <article className="group flex flex-col gap-3 rounded-lg border border-border bg-card p-4 transition hover:border-foreground/30">
      {cover ? (
        <Link to={href(`/posts/${post.slug}`)} className="block overflow-hidden rounded-md">
          <img
            src={cover}
            alt={post.coverImageAlt ?? post.title}
            loading="lazy"
            className="aspect-[16/9] w-full object-cover transition group-hover:scale-[1.02]"
          />
        </Link>
      ) : null}
      <div className="flex flex-col gap-2">
        {categoryName ? (
          <Link
            to={href(`/categories/${post.category!.slug}`)}
            className="w-fit text-xs font-medium uppercase tracking-wider text-muted-foreground hover:text-foreground"
          >
            {categoryName}
          </Link>
        ) : null}
        <h3 className="font-headline text-xl leading-snug">
          <Link to={href(`/posts/${post.slug}`)} className="hover:underline">
            {post.title}
          </Link>
        </h3>
        {post.summary ? (
          <p className="text-sm text-muted-foreground line-clamp-3">
            {post.summary}
          </p>
        ) : null}
        <div className="mt-1 flex items-center justify-between text-xs text-muted-foreground">
          <span>{post.author?.displayName ?? ""}</span>
          {post.readingMinutes ? (
            <span>{messages.home.minutesRead(post.readingMinutes)}</span>
          ) : null}
        </div>
      </div>
    </article>
  );
}
