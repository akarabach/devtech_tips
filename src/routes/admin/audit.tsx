import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "convex/react";
import { useI18n } from "@/lib/i18n/provider";
import { api } from "../../../convex/_generated/api";

export const Route = createFileRoute("/admin/audit")({
  component: AdminAudit,
});

function AdminAudit() {
  const { messages } = useI18n();
  const events = useQuery(api.audit.listRecentEvents, { limit: 100 });

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-5 p-8">
      <h1 className="font-headline text-2xl font-bold">{messages.admin.audit}</h1>

      {events === undefined ? (
        <p className="text-sm text-muted-foreground">{messages.common.loading}</p>
      ) : (
        <ul className="flex flex-col gap-2 text-sm">
          {events.map((e) => (
            <li
              key={e._id}
              className="flex flex-col gap-1 rounded-md border border-border bg-background p-3"
            >
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span>
                  <span className="font-mono">{e.action}</span>
                  {" · "}
                  {e.resourceType}
                  {":"}
                  <span className="ml-1 font-mono">{e.resourceId}</span>
                </span>
                <time>{new Date(e.createdAt).toLocaleString()}</time>
              </div>
              <div className="text-xs">
                {e.actor?.displayName ?? e.actor?.email ?? "system"}
              </div>
              {e.metadata ? (
                <pre className="overflow-x-auto rounded bg-muted p-2 text-[11px] text-muted-foreground">
                  {e.metadata}
                </pre>
              ) : null}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
