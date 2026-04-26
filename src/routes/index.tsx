import { createFileRoute } from "@tanstack/react-router";
import { createServerFn } from "@tanstack/react-start";
import { fetchAuthQuery } from "@/lib/auth-server";
import { HomePage } from "@/components/pages/home-page";
import { buildPageHead } from "@/lib/seo";
import { api } from "../../convex/_generated/api";

const loadHome = createServerFn({ method: "GET" }).handler(async () => {
  return fetchAuthQuery(api.home.landing, { locale: "ru" });
});

export const Route = createFileRoute("/")({
  loader: () => loadHome(),
  component: HomeRoute,
  head: () => {
    const head = buildPageHead({
      title: "devtech.tips — технические заметки",
      description:
        "Опенсорсный блог о фронтенде, бэкенде и инфраструктуре. Без воды.",
      locale: "ru",
      canonicalPath: "/",
    });
    return { meta: head.meta, links: head.links };
  },
});

function HomeRoute() {
  const data = Route.useLoaderData();
  return <HomePage data={data} />;
}
