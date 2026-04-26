import { createFileRoute, Link, Outlet, redirect, useRouterState } from "@tanstack/react-router";
import { useConvexAuth, useQuery } from "convex/react";
import { useI18n } from "@/lib/i18n/provider";
import { api } from "../../convex/_generated/api";

export const Route = createFileRoute("/admin")({
  ssr: false,
  beforeLoad: ({ context, location }) => {
    if (!context.isAuthenticated) {
      throw redirect({
        to: "/login",
        search: { redirect: location.pathname },
      });
    }
  },
  component: AdminLayout,
});

function AdminLayout() {
  const { messages } = useI18n();
  const { isLoading, isAuthenticated } = useConvexAuth();
  const me = useQuery(
    api.user.getCurrentUser,
    !isLoading && isAuthenticated ? {} : "skip"
  );

  if (me === undefined) {
    return (
      <div className="flex min-h-svh items-center justify-center text-sm text-muted-foreground">
        {messages.common.loading}
      </div>
    );
  }

  if (me.role !== "admin" && me.role !== "author") {
    return (
      <div className="mx-auto max-w-md py-16 text-center">
        <h1 className="font-headline text-2xl font-semibold">
          {messages.admin.forbidden}
        </h1>
      </div>
    );
  }

  return (
    <div className="grid min-h-svh grid-cols-[14rem_1fr]">
      <AdminSidebar isAdmin={me.role === "admin"} />
      <main className="bg-muted/20">
        <Outlet />
      </main>
    </div>
  );
}

function AdminSidebar({ isAdmin }: { isAdmin: boolean }) {
  const { messages } = useI18n();
  const pathname = useRouterState({ select: (s) => s.location.pathname });

  const items = [
    { to: "/admin", label: messages.admin.dashboard },
    { to: "/admin/posts", label: messages.admin.posts },
    { to: "/admin/categories", label: messages.admin.categories },
    { to: "/admin/tags", label: messages.admin.tags },
    { to: "/admin/comments", label: messages.admin.comments },
    ...(isAdmin
      ? [
          { to: "/admin/users", label: messages.admin.users },
          { to: "/admin/audit", label: messages.admin.audit },
        ]
      : []),
  ];

  return (
    <aside className="flex flex-col gap-1 border-r border-border bg-background p-3">
      <div className="px-2 py-2 font-headline text-lg font-bold">
        {messages.common.appName}
      </div>
      <nav className="flex flex-col gap-0.5 text-sm">
        {items.map((item) => {
          const active =
            item.to === "/admin"
              ? pathname === "/admin"
              : pathname.startsWith(item.to);
          return (
            <Link
              key={item.to}
              to={item.to}
              className={
                "rounded-md px-3 py-2 transition " +
                (active
                  ? "bg-secondary font-medium text-foreground"
                  : "text-muted-foreground hover:bg-secondary/60 hover:text-foreground")
              }
            >
              {item.label}
            </Link>
          );
        })}
      </nav>
      <div className="mt-auto px-2 pb-2">
        <Link to="/" className="text-xs text-muted-foreground hover:text-foreground">
          ← {messages.nav.home}
        </Link>
      </div>
    </aside>
  );
}
