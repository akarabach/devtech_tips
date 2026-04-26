import {
  DEFAULT_LOCALE,
  type Locale,
} from "@/lib/i18n/config";
import {
  matchSupportedLocale,
  resolveLocaleFromAcceptHeader,
} from "@/lib/i18n/resolve-locale";
import { localeFromPath } from "@/lib/i18n/routing";

/**
 * Pure function: resolve a locale given the parts of a request.
 * Priority: URL prefix > cookie > Accept-Language > default.
 */
export function resolveRequestLocale(input: {
  pathname: string;
  cookieLocale: string | null | undefined;
  acceptLanguage: string | null | undefined;
}): Locale {
  const fromPath = localeFromPath(input.pathname);
  if (fromPath !== null && fromPath !== DEFAULT_LOCALE) {
    return fromPath;
  }
  // If path starts with default locale (or no prefix), fall through to cookie/header.
  const fromCookie = matchSupportedLocale(input.cookieLocale ?? undefined);
  if (fromCookie !== null) {
    // But: if URL explicitly asked for non-default locale, that already returned above.
    // Cookie can't override a URL that says "/" (default) — caller decides.
    // Here we honor cookie when URL is at default-locale (no prefix or = "/ru").
    return fromCookie;
  }
  return resolveLocaleFromAcceptHeader(input.acceptLanguage ?? undefined);
}
