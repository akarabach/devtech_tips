import { DEFAULT_LOCALE, type Locale } from "@/lib/i18n/config";
import { ruMessages, type Messages } from "@/lib/i18n/messages/ru";
import { enMessages } from "@/lib/i18n/messages/en";

const catalogs = {
  ru: ruMessages,
  en: enMessages,
} satisfies Record<Locale, Messages>;

export { ruMessages, enMessages };
export type { Messages };

export function getMessages(locale: Locale): Messages {
  return catalogs[locale] ?? catalogs[DEFAULT_LOCALE];
}

export function getDirection(_locale: Locale) {
  return "ltr" as const;
}
