import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "convex/react";
import { useI18n } from "@/lib/i18n/provider";
import { api } from "../../../convex/_generated/api";

export const Route = createFileRoute("/admin/")({
  component: AdminDashboard,
});

function AdminDashboard() {
  const { messages } = useI18n();
  const drafts = useQuery(api.post.adminList, {
    locale: null,
    status: "draft",
  });
  const published = useQuery(api.post.adminList, {
    locale: null,
    status: "published",
  });

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-6 p-8">
      <h1 className="font-headline text-2xl font-bold">
        {messages.admin.dashboard}
      </h1>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <Card label={messages.admin.posts} value={(published?.length ?? 0).toString()} />
        <Card label="Draft" value={(drafts?.length ?? 0).toString()} />
        <Card label={messages.admin.comments} value="—" />
      </div>
      <div>
        <Link
          to="/admin/posts/new"
          className="inline-flex items-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground"
        >
          {messages.admin.newPost}
        </Link>
      </div>
    </div>
  );
}

function Card({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col gap-1 rounded-lg border border-border bg-background p-5">
      <span className="text-sm text-muted-foreground">{label}</span>
      <span className="font-headline text-3xl font-bold">{value}</span>
    </div>
  );
}
