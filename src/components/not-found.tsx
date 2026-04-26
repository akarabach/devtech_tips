import { Link } from "@tanstack/react-router";
import { useI18n } from "@/lib/i18n/provider";

export function NotFoundView() {
  const { messages, href } = useI18n();
  return (
    <div className="mx-auto flex min-h-[60vh] w-full max-w-md flex-col items-center justify-center gap-3 px-4 py-16 text-center">
      <p className="text-sm font-medium uppercase tracking-wider text-muted-foreground">
        404
      </p>
      <h1 className="font-headline text-2xl font-semibold">
        {messages.errors.notFound}
      </h1>
      <p className="text-sm text-muted-foreground">
        {messages.errors.notFoundDescription}
      </p>
      <Link
        to={href("/")}
        className="mt-2 rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground"
      >
        {messages.post.backToHome}
      </Link>
    </div>
  );
}

export function ErrorView({
  error,
  reset,
}: {
  error: Error;
  reset?: () => void;
}) {
  const { messages, href } = useI18n();
  return (
    <div className="mx-auto flex min-h-[60vh] w-full max-w-md flex-col items-center justify-center gap-3 px-4 py-16 text-center">
      <h1 className="font-headline text-2xl font-semibold">
        {messages.errors.serverError}
      </h1>
      <p className="text-sm text-muted-foreground">
        {messages.common.error}
      </p>
      {error?.message ? (
        <pre className="mt-2 max-w-full overflow-x-auto rounded-md border border-border bg-muted/30 p-3 text-xs text-muted-foreground">
          {error.message}
        </pre>
      ) : null}
      <div className="mt-2 flex gap-2">
        {reset ? (
          <button
            type="button"
            onClick={reset}
            className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground"
          >
            {messages.common.retry}
          </button>
        ) : null}
        <Link
          to={href("/")}
          className="rounded-md border border-border px-4 py-2 text-sm font-medium"
        >
          {messages.post.backToHome}
        </Link>
      </div>
    </div>
  );
}
