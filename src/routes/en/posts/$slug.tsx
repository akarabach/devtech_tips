import { createFileRoute, notFound } from "@tanstack/react-router";
import { createServerFn } from "@tanstack/react-start";
import { fetchAuthQuery } from "@/lib/auth-server";
import { PostPage } from "@/components/pages/post-page";
import { buildPostHead } from "@/lib/seo";
import { api } from "../../../../convex/_generated/api";

const loadPost = createServerFn({ method: "GET" })
  .inputValidator((data: { slug: string }) => data)
  .handler(async ({ data }) => {
    const post = await fetchAuthQuery(api.post.getBySlugForRender, {
      locale: "en",
      slug: data.slug,
    });
    if (!post) {
      throw notFound();
    }
    return post;
  });

export const Route = createFileRoute("/en/posts/$slug")({
  loader: ({ params }) => loadPost({ data: { slug: params.slug } }),
  component: PostRoute,
  head: ({ loaderData }) => {
    if (!loaderData) return {};
    const ruTranslation = loaderData.translations.find((t) => t.locale === "ru");
    const enTranslation = loaderData.translations.find((t) => t.locale === "en");
    const head = buildPostHead({
      title: loaderData.seoTitle ?? loaderData.title,
      description:
        loaderData.seoDescription ?? loaderData.summary ?? loaderData.title,
      locale: "en",
      canonicalPath: `/posts/${loaderData.slug}`,
      ogImage: loaderData.coverImageKey
        ? `${import.meta.env.VITE_CDN_BASE_URL}/${loaderData.coverImageKey}`
        : null,
      publishedAt: loaderData.publishedAt,
      updatedAt: loaderData.updatedAt,
      authorName: loaderData.author?.displayName ?? null,
      translations: {
        ru: ruTranslation ? `/posts/${ruTranslation.slug}` : undefined,
        en: enTranslation ? `/en/posts/${enTranslation.slug}` : undefined,
      },
    });
    return { meta: head.meta, links: head.links, scripts: head.scripts };
  },
});

function PostRoute() {
  const data = Route.useLoaderData();
  return <PostPage data={data} />;
}
