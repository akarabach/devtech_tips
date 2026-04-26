import {
  DEFAULT_LOCALE,
  isLocale,
  type Locale,
  SUPPORTED_LOCALES,
} from "@/lib/i18n/config";

/**
 * Returns the locale derived from the URL pathname.
 * `/` and `/posts/x`           => default locale (RU)
 * `/en` and `/en/posts/x`      => "en"
 * Anything else returns null so the caller can fall back to header/cookie.
 */
export function localeFromPath(pathname: string): Locale | null {
  const segments = pathname.split("/").filter(Boolean);
  if (segments.length === 0) {
    return DEFAULT_LOCALE;
  }
  const first = segments[0];
  if (first && isLocale(first)) {
    if (first === DEFAULT_LOCALE) {
      // /ru/... should redirect to /... (handled at __root). Treat as RU here.
      return first;
    }
    return first;
  }
  return DEFAULT_LOCALE;
}

/**
 * Strips the leading locale segment from a pathname (if present and not default).
 * "/en/posts/foo" -> "/posts/foo"; "/posts/foo" -> "/posts/foo"
 */
export function stripLocalePrefix(pathname: string): string {
  const segments = pathname.split("/").filter(Boolean);
  if (segments.length === 0) return "/";
  if (segments[0] && isLocale(segments[0])) {
    const rest = segments.slice(1).join("/");
    return rest === "" ? "/" : `/${rest}`;
  }
  return pathname;
}

/**
 * Adds a locale prefix to a pathname for non-default locales.
 * Default locale (RU) keeps clean URLs.
 */
export function localizeHref(href: string, locale: Locale): string {
  // External link: leave unchanged.
  if (/^[a-z][a-z\d+\-.]*:/i.test(href) || href.startsWith("//")) {
    return href;
  }

  const path = stripLocalePrefix(href.startsWith("/") ? href : `/${href}`);

  if (locale === DEFAULT_LOCALE) {
    return path;
  }
  return path === "/" ? `/${locale}` : `/${locale}${path}`;
}

/**
 * Builds the alternates object for the given canonical (locale-stripped) path.
 * Keys: each supported locale + "x-default".
 */
export function hreflangAlternates(canonicalPath: string): Record<string, string> {
  const path = stripLocalePrefix(canonicalPath);
  const map: Record<string, string> = {};
  for (const locale of SUPPORTED_LOCALES) {
    map[locale] = localizeHref(path, locale);
  }
  map["x-default"] = localizeHref(path, DEFAULT_LOCALE);
  return map;
}
