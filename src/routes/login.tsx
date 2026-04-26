import { useState } from "react";
import { createFileRoute, useNavigate, redirect } from "@tanstack/react-router";
import { z } from "zod";
import { useI18n } from "@/lib/i18n/provider";
import { authClient } from "@/lib/auth-client";

const searchSchema = z.object({ redirect: z.string().optional() });

function isSafeRedirect(value: string | undefined): value is string {
  return typeof value === "string" && value.startsWith("/") && !value.startsWith("//");
}

export const Route = createFileRoute("/login")({
  validateSearch: (s: Record<string, unknown>) => searchSchema.parse(s),
  beforeLoad: ({ context, search }) => {
    if (context.isAuthenticated) {
      throw redirect({
        href: isSafeRedirect(search.redirect) ? search.redirect : "/",
      });
    }
  },
  component: LoginPage,
});

function LoginPage() {
  const { messages, href } = useI18n();
  const navigate = useNavigate();
  const search = Route.useSearch();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleEmailSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const result = await authClient.signIn.email({
        email,
        password,
        callbackURL: isSafeRedirect(search.redirect) ? search.redirect : "/",
      });
      if (result.error) {
        setError(messages.auth.invalidCredentials);
        return;
      }
      await navigate({
        to: isSafeRedirect(search.redirect) ? search.redirect : "/",
      });
    } catch {
      setError(messages.auth.unexpectedError);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleGoogle() {
    setError(null);
    try {
      await authClient.signIn.social({
        provider: "google",
        callbackURL: isSafeRedirect(search.redirect) ? search.redirect : "/",
      });
    } catch {
      setError(messages.auth.unexpectedError);
    }
  }

  return (
    <div className="mx-auto flex w-full max-w-md flex-col gap-6 px-4 py-16">
      <h1 className="font-headline text-2xl font-bold">{messages.auth.signIn}</h1>

      <button
        type="button"
        onClick={handleGoogle}
        className="rounded-md border border-border bg-background px-4 py-2 text-sm font-medium hover:bg-secondary"
      >
        {messages.auth.continueWithGoogle}
      </button>

      <div className="flex items-center gap-2 text-xs text-muted-foreground">
        <span className="h-px flex-1 bg-border" />
        <span>{messages.auth.orUseEmail}</span>
        <span className="h-px flex-1 bg-border" />
      </div>

      <form onSubmit={handleEmailSubmit} className="flex flex-col gap-3">
        <label className="flex flex-col gap-1 text-sm">
          <span className="text-muted-foreground">{messages.auth.emailLabel}</span>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder={messages.auth.emailPlaceholder}
            className="rounded-md border border-border bg-background px-3 py-2"
          />
        </label>
        <label className="flex flex-col gap-1 text-sm">
          <span className="text-muted-foreground">
            {messages.auth.passwordLabel}
          </span>
          <input
            type="password"
            required
            minLength={8}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder={messages.auth.passwordPlaceholder}
            className="rounded-md border border-border bg-background px-3 py-2"
          />
        </label>
        {error ? <p className="text-sm text-destructive">{error}</p> : null}
        <button
          type="submit"
          disabled={submitting}
          className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground disabled:opacity-60"
        >
          {submitting ? messages.auth.signingIn : messages.auth.signInWithEmail}
        </button>
      </form>

      <p className="text-sm text-muted-foreground">
        {messages.auth.noAccount}{" "}
        <a href={href("/register")} className="underline underline-offset-4">
          {messages.auth.signUp}
        </a>
      </p>
    </div>
  );
}
