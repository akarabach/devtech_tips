import { createFileRoute } from "@tanstack/react-router";
import { createServerFn } from "@tanstack/react-start";
import { fetchAuthQuery } from "@/lib/auth-server";
import { CategoriesIndexPage } from "@/components/pages/categories-index";
import { buildPageHead } from "@/lib/seo";
import { api } from "../../../../convex/_generated/api";

const loadCategories = createServerFn({ method: "GET" }).handler(async () => {
  return fetchAuthQuery(api.category.listPublic, {});
});

export const Route = createFileRoute("/en/categories/")({
  loader: () => loadCategories(),
  component: CategoriesRoute,
  head: () => {
    const head = buildPageHead({
      title: "Categories — devtech.tips",
      description: "All categories on the devtech.tips tech blog.",
      locale: "en",
      canonicalPath: "/categories",
    });
    return { meta: head.meta, links: head.links };
  },
});

function CategoriesRoute() {
  const data = Route.useLoaderData();
  return <CategoriesIndexPage data={data} />;
}
