import { createFileRoute } from "@tanstack/react-router";
import { createServerFn } from "@tanstack/react-start";
import { fetchAuthQuery } from "@/lib/auth-server";
import { TagsIndexPage } from "@/components/pages/tags-index";
import { buildPageHead } from "@/lib/seo";
import { api } from "../../../../convex/_generated/api";

const loadTags = createServerFn({ method: "GET" }).handler(async () => {
  return fetchAuthQuery(api.tag.listPublic, {});
});

export const Route = createFileRoute("/en/tags/")({
  loader: () => loadTags(),
  component: TagsRoute,
  head: () => {
    const head = buildPageHead({
      title: "Tags — devtech.tips",
      description: "All tags on the devtech.tips tech blog.",
      locale: "en",
      canonicalPath: "/tags",
    });
    return { meta: head.meta, links: head.links };
  },
});

function TagsRoute() {
  const data = Route.useLoaderData();
  return <TagsIndexPage data={data} />;
}
