import { ConvexBetterAuthProvider } from "@convex-dev/better-auth/react";
import { createServerFn } from "@tanstack/react-start";
import {
  getCookie,
  getRequestHeader,
  getRequestProtocol,
  getRequestUrl,
  setCookie,
} from "@tanstack/react-start/server";
import {
  createRootRoute,
  HeadContent,
  Outlet,
  Scripts,
} from "@tanstack/react-router";
import { TanStackRouterDevtoolsPanel } from "@tanstack/react-router-devtools";
import { TanStackDevtools } from "@tanstack/react-devtools";
import appCss from "../styles.css?url";
import { authClient } from "@/lib/auth-client";
import { getToken } from "@/lib/auth-server";
import { convexClient } from "@/lib/convex";
import { getDirection } from "@/lib/i18n/catalog";
import {
  type Locale,
  LOCALE_COOKIE_NAME,
  LOCALE_COOKIE_OPTIONS,
} from "@/lib/i18n/config";
import { resolveRequestLocale } from "@/lib/i18n/server";
import { I18nProvider } from "@/lib/i18n/provider";
import { SiteShell } from "@/components/site-shell";
import { ErrorView, NotFoundView } from "@/components/not-found";

const getAppBootstrap = createServerFn({ method: "GET" }).handler(async () => {
  const token = await getToken();
  const url = getRequestUrl();
  const cookieLocale = getCookie(LOCALE_COOKIE_NAME);
  const locale = resolveRequestLocale({
    pathname: url.pathname,
    cookieLocale,
    acceptLanguage: getRequestHeader("accept-language"),
  });

  if (cookieLocale !== locale) {
    setCookie(LOCALE_COOKIE_NAME, locale, {
      ...LOCALE_COOKIE_OPTIONS,
      secure: getRequestProtocol() === "https",
    });
  }

  return {
    locale,
    token,
  };
});

export const Route = createRootRoute({
  beforeLoad: async () => {
    const { locale, token } = await getAppBootstrap();
    return {
      isAuthenticated: Boolean(token),
      locale,
      token,
    };
  },
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "devtech.tips" },
      {
        name: "description",
        content: "Опенсорсный блог о фронтенде, бэкенде и инфраструктуре.",
      },
    ],
    links: [{ rel: "stylesheet", href: appCss }],
  }),
  component: RootApp,
  shellComponent: RootDocument,
  notFoundComponent: NotFoundView,
  errorComponent: ({ error, reset }) => <ErrorView error={error} reset={reset} />,
});

function RootApp() {
  const { locale, token } = Route.useRouteContext();

  return (
    <ConvexBetterAuthProvider
      authClient={authClient}
      client={convexClient}
      initialToken={token}
    >
      <I18nProvider initialLocale={locale}>
        <SiteShell>
          <Outlet />
        </SiteShell>
      </I18nProvider>
    </ConvexBetterAuthProvider>
  );
}

function RootDocument({ children }: { children: React.ReactNode }) {
  const { locale } = Route.useRouteContext() as { locale: Locale };

  return (
    <html dir={getDirection(locale)} lang={locale}>
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        <TanStackDevtools
          config={{ position: "bottom-right" }}
          plugins={[
            {
              name: "Tanstack Router",
              render: <TanStackRouterDevtoolsPanel />,
            },
          ]}
        />
        <Scripts />
      </body>
    </html>
  );
}
