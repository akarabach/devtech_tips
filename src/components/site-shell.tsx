import type { ReactNode } from "react";
import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { useConvexAuth, useQuery } from "convex/react";
import { useI18n } from "@/lib/i18n/provider";
import { LocaleSwitcher } from "@/components/locale-switcher";
import { authClient } from "@/lib/auth-client";
import { api } from "../../convex/_generated/api";

const HIDE_SHELL_PREFIXES = ["/admin"];

export function SiteShell({ children }: { children: ReactNode }) {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const hideShell = HIDE_SHELL_PREFIXES.some((p) => pathname.startsWith(p));

  if (hideShell) {
    return <>{children}</>;
  }

  return (
    <div className="flex min-h-svh flex-col">
      <SiteHeader />
      <main className="flex-1">{children}</main>
      <SiteFooter />
    </div>
  );
}

function SiteHeader() {
  const { messages, href } = useI18n();

  return (
    <header className="sticky top-0 z-30 border-b border-border bg-background/85 backdrop-blur">
      <div className="mx-auto flex h-14 w-full max-w-6xl items-center justify-between gap-4 px-4">
        <Link
          to={href("/")}
          className="font-headline text-lg font-bold tracking-tight"
        >
          {messages.common.appName}
        </Link>
        <nav className="flex items-center gap-5 text-sm">
          <Link
            to={href("/")}
            className="text-muted-foreground hover:text-foreground"
          >
            {messages.nav.home}
          </Link>
          <Link
            to={href("/categories")}
            className="text-muted-foreground hover:text-foreground"
          >
            {messages.nav.categories}
          </Link>
          <Link
            to={href("/tags")}
            className="text-muted-foreground hover:text-foreground"
          >
            {messages.nav.tags}
          </Link>
          <LocaleSwitcher />
          <UserMenu />
        </nav>
      </div>
    </header>
  );
}

function UserMenu() {
  const { messages, href } = useI18n();
  const navigate = useNavigate();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const { isLoading, isAuthenticated } = useConvexAuth();
  const me = useQuery(
    api.user.getCurrentUser,
    !isLoading && isAuthenticated ? {} : "skip"
  );

  if (isLoading) {
    return <span className="h-2 w-2 animate-pulse rounded-full bg-muted" />;
  }

  if (!isAuthenticated || !me) {
    return (
      <Link
        to={href("/login")}
        search={{ redirect: pathname }}
        className="text-foreground underline-offset-4 hover:underline"
      >
        {messages.nav.login}
      </Link>
    );
  }

  const isAuthor = me.role === "admin" || me.role === "author";

  return (
    <div className="flex items-center gap-3">
      {isAuthor ? (
        <Link
          to="/admin"
          className="rounded-md border border-border px-2 py-0.5 text-xs hover:bg-secondary"
        >
          {messages.nav.admin}
        </Link>
      ) : null}
      <span className="hidden text-foreground sm:inline" title={me.email ?? undefined}>
        {me.displayName ?? me.email ?? ""}
      </span>
      <button
        type="button"
        onClick={async () => {
          await authClient.signOut();
          await navigate({ to: href("/") });
        }}
        className="text-muted-foreground hover:text-foreground"
      >
        {messages.nav.logout}
      </button>
    </div>
  );
}

function SiteFooter() {
  const { messages } = useI18n();
  const year = new Date().getFullYear();
  return (
    <footer className="border-t border-border py-6 text-sm text-muted-foreground">
      <div className="mx-auto flex w-full max-w-6xl flex-col items-center justify-between gap-2 px-4 md:flex-row">
        <span>
          © {year} {messages.common.appName}
        </span>
        <span>{messages.common.tagline}</span>
      </div>
    </footer>
  );
}
