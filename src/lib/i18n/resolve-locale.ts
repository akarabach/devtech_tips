import {
  DEFAULT_LOCALE,
  isLocale,
  type Locale,
  SUPPORTED_LOCALES,
} from "@/lib/i18n/config";

function normalizeLocaleToken(value: string | null | undefined) {
  if (!value) {
    return null;
  }

  const [token] = value.trim().split(/[;,]/, 1);

  if (!token) {
    return null;
  }

  return token.toLowerCase().split("-")[0] ?? null;
}

export function matchSupportedLocale(
  input: string | null | undefined
): Locale | null {
  const normalized = normalizeLocaleToken(input);

  if (!normalized || !isLocale(normalized)) {
    return null;
  }

  return normalized;
}

function parseAcceptLanguage(input: string) {
  return input
    .split(",")
    .map((entry) => {
      const [tag, ...params] = entry.trim().split(";");
      const qualityParam = params.find((param) =>
        param.trim().startsWith("q=")
      );
      const quality = qualityParam
        ? Number.parseFloat(qualityParam.trim().slice(2))
        : 1;

      return {
        locale: matchSupportedLocale(tag),
        quality: Number.isFinite(quality) ? quality : 0,
      };
    })
    .filter(
      (entry): entry is { locale: Locale; quality: number } =>
        entry.locale !== null
    )
    .sort((left, right) => right.quality - left.quality);
}

export function resolveLocaleFromAcceptHeader(
  input: string | null | undefined
): Locale {
  const directMatch = matchSupportedLocale(input);
  if (directMatch) {
    return directMatch;
  }

  if (!input) {
    return DEFAULT_LOCALE;
  }

  const accepted = parseAcceptLanguage(input)[0]?.locale;
  return accepted ?? DEFAULT_LOCALE;
}

export { SUPPORTED_LOCALES };
