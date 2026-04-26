import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "convex/react";
import { useI18n } from "@/lib/i18n/provider";
import { api } from "../../../../convex/_generated/api";

export const Route = createFileRoute("/admin/posts/")({
  component: AdminPostsList,
});

function AdminPostsList() {
  const { messages } = useI18n();
  const posts = useQuery(api.post.adminList, {
    locale: null,
    status: null,
  });

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 p-8">
      <header className="flex items-center justify-between">
        <h1 className="font-headline text-2xl font-bold">
          {messages.admin.posts}
        </h1>
        <Link
          to="/admin/posts/new"
          className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground"
        >
          {messages.admin.newPost}
        </Link>
      </header>

      {posts === undefined ? (
        <p className="text-sm text-muted-foreground">{messages.common.loading}</p>
      ) : posts.length === 0 ? (
        <p className="text-sm text-muted-foreground">{messages.comments.empty}</p>
      ) : (
        <table className="w-full overflow-hidden rounded-md border border-border bg-background text-sm">
          <thead className="bg-muted/50 text-left text-xs uppercase tracking-wider text-muted-foreground">
            <tr>
              <th className="px-4 py-2">Title</th>
              <th className="px-4 py-2">Locale</th>
              <th className="px-4 py-2">Status</th>
              <th className="px-4 py-2">Author</th>
              <th className="px-4 py-2">Updated</th>
              <th className="px-4 py-2"></th>
            </tr>
          </thead>
          <tbody>
            {posts.map((p) => (
              <tr key={p._id} className="border-t border-border">
                <td className="px-4 py-2 font-medium">{p.title}</td>
                <td className="px-4 py-2 text-muted-foreground">
                  {p.locale.toUpperCase()}
                </td>
                <td className="px-4 py-2">
                  <span
                    className={
                      "rounded-full px-2 py-0.5 text-xs " +
                      (p.status === "published"
                        ? "bg-green-100 text-green-800 dark:bg-green-950 dark:text-green-300"
                        : p.status === "draft"
                          ? "bg-yellow-100 text-yellow-800 dark:bg-yellow-950 dark:text-yellow-300"
                          : "bg-muted text-muted-foreground")
                    }
                  >
                    {p.status}
                  </span>
                </td>
                <td className="px-4 py-2 text-muted-foreground">
                  {p.author ?? "—"}
                </td>
                <td className="px-4 py-2 text-muted-foreground">
                  {new Date(p.updatedAt).toLocaleDateString()}
                </td>
                <td className="px-4 py-2 text-right">
                  <Link
                    to="/admin/posts/$id"
                    params={{ id: p._id }}
                    className="text-sm underline underline-offset-4"
                  >
                    {messages.common.edit}
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
