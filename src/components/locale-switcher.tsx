import { useNavigate, useRouterState } from "@tanstack/react-router";
import { useI18n } from "@/lib/i18n/provider";
import { SUPPORTED_LOCALES, type Locale } from "@/lib/i18n/config";
import { localizeHref, stripLocalePrefix } from "@/lib/i18n/routing";

export function LocaleSwitcher() {
  const { locale, setLocale } = useI18n();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const navigate = useNavigate();

  async function onChange(next: Locale) {
    if (next === locale) return;
    await setLocale(next);
    const targetPath = localizeHref(stripLocalePrefix(pathname), next);
    await navigate({ to: targetPath });
  }

  return (
    <div className="flex items-center gap-1 text-sm">
      {SUPPORTED_LOCALES.map((code) => (
        <button
          key={code}
          type="button"
          onClick={() => onChange(code)}
          className={
            code === locale
              ? "font-medium text-foreground"
              : "text-muted-foreground hover:text-foreground"
          }
          aria-pressed={code === locale}
        >
          {code.toUpperCase()}
        </button>
      ))}
    </div>
  );
}
