import { createContext, type ReactNode, use, useEffect, useState } from "react";
import { useRouter } from "@tanstack/react-router";
import {
  type Locale,
  LOCALE_COOKIE_MAX_AGE,
  LOCALE_COOKIE_NAME,
} from "@/lib/i18n/config";
import { getDirection, getMessages, type Messages } from "@/lib/i18n/catalog";
import { localizeHref } from "@/lib/i18n/routing";

type I18nContextValue = {
  locale: Locale;
  messages: Messages;
  setLocale: (locale: Locale) => Promise<void>;
  /** Localizes an internal href for the current locale. */
  href: (path: string) => string;
};

const I18nContext = createContext<I18nContextValue | null>(null);

function writeLocaleCookie(locale: Locale) {
  const secure = window.location.protocol === "https:" ? "; Secure" : "";
  document.cookie = `${LOCALE_COOKIE_NAME}=${locale}; Max-Age=${LOCALE_COOKIE_MAX_AGE}; Path=/; SameSite=Lax${secure}`;
}

export function I18nProvider({
  children,
  initialLocale,
}: {
  children: ReactNode;
  initialLocale: Locale;
}) {
  const router = useRouter();
  const [locale, setLocaleState] = useState(initialLocale);
  const messages = getMessages(locale);

  useEffect(() => {
    document.documentElement.lang = locale;
    document.documentElement.dir = getDirection(locale);
  }, [locale]);

  async function setLocale(nextLocale: Locale) {
    if (nextLocale === locale) {
      return;
    }
    setLocaleState(nextLocale);
    writeLocaleCookie(nextLocale);
    document.documentElement.lang = nextLocale;
    document.documentElement.dir = getDirection(nextLocale);
    await router.invalidate({ sync: true });
  }

  return (
    <I18nContext
      value={{
        locale,
        messages,
        setLocale,
        href: (path) => localizeHref(path, locale),
      }}
    >
      {children}
    </I18nContext>
  );
}

export function useI18n() {
  const context = use(I18nContext);
  if (!context) {
    throw new Error("useI18n must be used within an I18nProvider");
  }
  return context;
}
