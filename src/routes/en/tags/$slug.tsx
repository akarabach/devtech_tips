import { createFileRoute } from "@tanstack/react-router";
import { createServerFn } from "@tanstack/react-start";
import { fetchAuthQuery } from "@/lib/auth-server";
import { TagPage } from "@/components/pages/tag-page";
import { buildPageHead } from "@/lib/seo";
import { api } from "../../../../convex/_generated/api";

const loadTag = createServerFn({ method: "GET" })
  .inputValidator((data: { slug: string }) => data)
  .handler(async ({ data }) => {
    return fetchAuthQuery(api.post.listByTag, {
      locale: "en",
      tagSlug: data.slug,
      limit: null,
    });
  });

export const Route = createFileRoute("/en/tags/$slug")({
  loader: ({ params }) => loadTag({ data: { slug: params.slug } }),
  component: TagRoute,
  head: ({ loaderData }) => {
    if (!loaderData?.tag) return {};
    const head = buildPageHead({
      title: `#${loaderData.tag.name_en} — devtech.tips`,
      description: `Posts tagged ${loaderData.tag.name_en}`,
      locale: "en",
      canonicalPath: `/tags/${loaderData.tag.slug}`,
    });
    return { meta: head.meta, links: head.links };
  },
});

function TagRoute() {
  const data = Route.useLoaderData();
  return <TagPage data={data} />;
}
