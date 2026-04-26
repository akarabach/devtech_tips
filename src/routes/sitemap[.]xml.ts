import { createFileRoute } from "@tanstack/react-router";
import { fetchAuthQuery } from "@/lib/auth-server";
import { env } from "@/env";
import { api } from "../../convex/_generated/api";

const SITE_URL = env.VITE_SITE_URL.replace(/\/$/, "");

function buildPostUrl(locale: "ru" | "en", slug: string) {
  return locale === "ru"
    ? `${SITE_URL}/posts/${slug}`
    : `${SITE_URL}/${locale}/posts/${slug}`;
}

export const Route = createFileRoute("/sitemap.xml")({
  server: {
    handlers: {
      GET: async () => {
        const posts = await fetchAuthQuery(api.home.sitemap, {});

        const grouped = new Map<
          string,
          Array<(typeof posts)[number]>
        >();
        for (const p of posts) {
          if (!grouped.has(p.translationGroupId)) {
            grouped.set(p.translationGroupId, []);
          }
          grouped.get(p.translationGroupId)!.push(p);
        }

        const homeUrls = `
  <url>
    <loc>${SITE_URL}/</loc>
    <xhtml:link rel="alternate" hreflang="ru" href="${SITE_URL}/" />
    <xhtml:link rel="alternate" hreflang="en" href="${SITE_URL}/en" />
    <xhtml:link rel="alternate" hreflang="x-default" href="${SITE_URL}/" />
  </url>
  <url>
    <loc>${SITE_URL}/en</loc>
    <xhtml:link rel="alternate" hreflang="ru" href="${SITE_URL}/" />
    <xhtml:link rel="alternate" hreflang="en" href="${SITE_URL}/en" />
    <xhtml:link rel="alternate" hreflang="x-default" href="${SITE_URL}/" />
  </url>`;

        const postUrls = [...grouped.values()]
          .flatMap((group) =>
            group.map((p) => {
              const alternates = group
                .map(
                  (other) =>
                    `    <xhtml:link rel="alternate" hreflang="${other.locale}" href="${buildPostUrl(other.locale, other.slug)}" />`
                )
                .join("\n");
              const ru = group.find((g) => g.locale === "ru");
              const xDefault = ru ?? group[0]!;
              const lastmod = p.updatedAt
                ? new Date(p.updatedAt).toISOString()
                : "";
              return `  <url>
    <loc>${buildPostUrl(p.locale, p.slug)}</loc>
${alternates}
    <xhtml:link rel="alternate" hreflang="x-default" href="${buildPostUrl(xDefault.locale, xDefault.slug)}" />
    ${lastmod ? `<lastmod>${lastmod}</lastmod>` : ""}
  </url>`;
            })
          )
          .join("\n");

        const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset
  xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
  xmlns:xhtml="http://www.w3.org/1999/xhtml">${homeUrls}
${postUrls}
</urlset>`;

        return new Response(xml, {
          headers: {
            "content-type": "application/xml; charset=utf-8",
            "cache-control": "public, max-age=300, s-maxage=600",
          },
        });
      },
    },
  },
});
