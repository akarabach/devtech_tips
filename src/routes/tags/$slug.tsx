import { createFileRoute } from "@tanstack/react-router";
import { createServerFn } from "@tanstack/react-start";
import { fetchAuthQuery } from "@/lib/auth-server";
import { TagPage } from "@/components/pages/tag-page";
import { buildPageHead } from "@/lib/seo";
import { api } from "../../../convex/_generated/api";

const loadTag = createServerFn({ method: "GET" })
  .inputValidator((data: { slug: string }) => data)
  .handler(async ({ data }) => {
    return fetchAuthQuery(api.post.listByTag, {
      locale: "ru",
      tagSlug: data.slug,
      limit: null,
    });
  });

export const Route = createFileRoute("/tags/$slug")({
  loader: ({ params }) => loadTag({ data: { slug: params.slug } }),
  component: TagRoute,
  head: ({ loaderData }) => {
    if (!loaderData?.tag) return {};
    const head = buildPageHead({
      title: `#${loaderData.tag.name_ru} — devtech.tips`,
      description: `Статьи с тегом ${loaderData.tag.name_ru}`,
      locale: "ru",
      canonicalPath: `/tags/${loaderData.tag.slug}`,
    });
    return { meta: head.meta, links: head.links };
  },
});

function TagRoute() {
  const data = Route.useLoaderData();
  return <TagPage data={data} />;
}
