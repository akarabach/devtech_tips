import { createFileRoute } from "@tanstack/react-router";
import { createServerFn } from "@tanstack/react-start";
import { fetchAuthQuery } from "@/lib/auth-server";
import { CategoryPage } from "@/components/pages/category-page";
import { buildPageHead } from "@/lib/seo";
import { api } from "../../../convex/_generated/api";

const loadCategory = createServerFn({ method: "GET" })
  .inputValidator((data: { slug: string }) => data)
  .handler(async ({ data }) => {
    return fetchAuthQuery(api.post.listByCategory, {
      locale: "ru",
      categorySlug: data.slug,
      limit: null,
    });
  });

export const Route = createFileRoute("/categories/$slug")({
  loader: ({ params }) => loadCategory({ data: { slug: params.slug } }),
  component: CategoryRoute,
  head: ({ loaderData }) => {
    if (!loaderData?.category) return {};
    const head = buildPageHead({
      title: `${loaderData.category.name_ru} — devtech.tips`,
      description:
        loaderData.category.description_ru ??
        `Статьи в категории ${loaderData.category.name_ru}`,
      locale: "ru",
      canonicalPath: `/categories/${loaderData.category.slug}`,
    });
    return { meta: head.meta, links: head.links };
  },
});

function CategoryRoute() {
  const data = Route.useLoaderData();
  return <CategoryPage data={data} />;
}
