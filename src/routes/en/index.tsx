import { createFileRoute } from "@tanstack/react-router";
import { createServerFn } from "@tanstack/react-start";
import { fetchAuthQuery } from "@/lib/auth-server";
import { HomePage } from "@/components/pages/home-page";
import { buildPageHead } from "@/lib/seo";
import { api } from "../../../convex/_generated/api";

const loadHome = createServerFn({ method: "GET" }).handler(async () => {
  return fetchAuthQuery(api.home.landing, { locale: "en" });
});

export const Route = createFileRoute("/en/")({
  loader: () => loadHome(),
  component: HomeRoute,
  head: () => {
    const head = buildPageHead({
      title: "devtech.tips — tech notes",
      description:
        "Opensource blog on frontend, backend, and infrastructure. No fluff.",
      locale: "en",
      canonicalPath: "/",
    });
    return { meta: head.meta, links: head.links };
  },
});

function HomeRoute() {
  const data = Route.useLoaderData();
  return <HomePage data={data} />;
}
