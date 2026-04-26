import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery } from "convex/react";
import { useI18n } from "@/lib/i18n/provider";
import { api } from "../../../convex/_generated/api";
import type { Id } from "../../../convex/_generated/dataModel";

const ROLES = ["admin", "author", "reader"] as const;

export const Route = createFileRoute("/admin/users")({
  component: AdminUsers,
});

function AdminUsers() {
  const { messages } = useI18n();
  const users = useQuery(api.user.adminListUsers, { role: null });
  const setRole = useMutation(api.user.setUserRole);

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-5 p-8">
      <h1 className="font-headline text-2xl font-bold">{messages.admin.users}</h1>

      {users === undefined ? (
        <p className="text-sm text-muted-foreground">{messages.common.loading}</p>
      ) : (
        <table className="w-full overflow-hidden rounded-md border border-border bg-background text-sm">
          <thead className="bg-muted/50 text-left text-xs uppercase tracking-wider text-muted-foreground">
            <tr>
              <th className="px-4 py-2">Name</th>
              <th className="px-4 py-2">Email</th>
              <th className="px-4 py-2">Locale</th>
              <th className="px-4 py-2">Role</th>
              <th className="px-4 py-2">Created</th>
            </tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u._id} className="border-t border-border">
                <td className="px-4 py-2">{u.displayName ?? "—"}</td>
                <td className="px-4 py-2 text-muted-foreground">
                  {u.email ?? "—"}
                </td>
                <td className="px-4 py-2 text-muted-foreground">
                  {u.locale.toUpperCase()}
                </td>
                <td className="px-4 py-2">
                  <select
                    value={u.role}
                    onChange={async (e) => {
                      const newRole = e.target.value as (typeof ROLES)[number];
                      if (newRole === u.role) return;
                      await setRole({
                        userId: u._id as Id<"user">,
                        role: newRole,
                      });
                    }}
                    className="rounded-md border border-border bg-background px-2 py-1 text-sm"
                  >
                    {ROLES.map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </select>
                </td>
                <td className="px-4 py-2 text-muted-foreground">
                  {new Date(u.createdAt).toLocaleDateString()}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
