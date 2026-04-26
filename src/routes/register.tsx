import { useState } from "react";
import { createFileRoute, useNavigate, redirect } from "@tanstack/react-router";
import { z } from "zod";
import { useI18n } from "@/lib/i18n/provider";
import { authClient } from "@/lib/auth-client";

const searchSchema = z.object({ redirect: z.string().optional() });

function isSafeRedirect(value: string | undefined): value is string {
  return typeof value === "string" && value.startsWith("/") && !value.startsWith("//");
}

export const Route = createFileRoute("/register")({
  validateSearch: (s: Record<string, unknown>) => searchSchema.parse(s),
  beforeLoad: ({ context, search }) => {
    if (context.isAuthenticated) {
      throw redirect({
        href: isSafeRedirect(search.redirect) ? search.redirect : "/",
      });
    }
  },
  component: RegisterPage,
});

function RegisterPage() {
  const { messages, href } = useI18n();
  const navigate = useNavigate();
  const search = Route.useSearch();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    if (password.length < 8) {
      setError(messages.auth.passwordTooShort);
      return;
    }
    if (password !== confirm) {
      setError(messages.auth.passwordsDoNotMatch);
      return;
    }
    setSubmitting(true);
    try {
      const result = await authClient.signUp.email({
        email,
        password,
        name,
        callbackURL: isSafeRedirect(search.redirect) ? search.redirect : "/",
      });
      if (result.error) {
        const code = result.error.code ?? result.error.message ?? "";
        if (/exists|already/i.test(String(code))) {
          setError(messages.auth.emailAlreadyExists);
        } else {
          setError(messages.auth.unexpectedError);
        }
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
      <h1 className="font-headline text-2xl font-bold">{messages.auth.signUp}</h1>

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

      <form onSubmit={handleSubmit} className="flex flex-col gap-3">
        <label className="flex flex-col gap-1 text-sm">
          <span className="text-muted-foreground">{messages.auth.nameLabel}</span>
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={messages.auth.namePlaceholder}
            className="rounded-md border border-border bg-background px-3 py-2"
          />
        </label>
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
        <label className="flex flex-col gap-1 text-sm">
          <span className="text-muted-foreground">
            {messages.auth.confirmPasswordLabel}
          </span>
          <input
            type="password"
            required
            minLength={8}
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            className="rounded-md border border-border bg-background px-3 py-2"
          />
        </label>
        {error ? <p className="text-sm text-destructive">{error}</p> : null}
        <button
          type="submit"
          disabled={submitting}
          className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground disabled:opacity-60"
        >
          {submitting
            ? messages.auth.creatingAccount
            : messages.auth.createAccountWithEmail}
        </button>
      </form>

      <p className="text-sm text-muted-foreground">
        {messages.auth.haveAccount}{" "}
        <a href={href("/login")} className="underline underline-offset-4">
          {messages.auth.signIn}
        </a>
      </p>
    </div>
  );
}
