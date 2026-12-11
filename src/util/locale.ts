import queryString from 'query-string';
import messages_bg from '../translations/bg.json';
import messages_cs from '../translations/cs.json';
import messages_de from '../translations/de.json';
import messages_es from '../translations/es.json';
import messages_fi from '../translations/fi.json';
import messages_fr from '../translations/fr.json';
import messages_hu from '../translations/hu.json';
import messages_it from '../translations/it.json';
import messages_nl from '../translations/nl.json';
import messages_pl from '../translations/pl.json';
import messages_pt from '../translations/pt.json';
import messages_ru from '../translations/ru.json';
import messages_sv from '../translations/sv.json';
import messages_uk from '../translations/uk.json';

export const DEFAULT_LANGUAGE = 'en';

export const MESSAGES: {[language: string]: {[message_id: string]: string}} = {
  bg: messages_bg,
  cs: messages_cs,
  de: messages_de,
  es: messages_es,
  fi: messages_fi,
  fr: messages_fr,
  hu: messages_hu,
  it: messages_it,
  nl: messages_nl,
  pl: messages_pl,
  pt: messages_pt,
  ru: messages_ru,
  sv: messages_sv,
  uk: messages_uk,
};

export const SUPPORTED_LANGUAGES = new Set<string>([
  DEFAULT_LANGUAGE,
  ...Object.keys(MESSAGES),
]);

/**
 * Extracts the trimmed `lang` query parameter value from a URL search string,
 * or returns `undefined` if absent or blank.
 */
export function getLangParam(search: string | undefined): string | undefined {
  if (!search) {
    return undefined;
  }
  const value = new URLSearchParams(search).get('lang');
  const trimmed = value?.trim();
  return trimmed || undefined;
}

/**
 * Extracts the lowercase primary language subtag from a locale string
 * (e.g. "de-DE" -> "de", "nl_NL" -> "nl", "en-GB" -> "en").
 */
export function extractPrimaryLanguage(
  locale: string | null | undefined,
): string | undefined {
  if (!locale) {
    return undefined;
  }
  const trimmed = locale.trim();
  if (!trimmed) {
    return undefined;
  }
  const primary = trimmed.split(/[-_.@]/)[0].toLowerCase();
  return primary || undefined;
}

export interface ResolveLanguageOptions {
  /** Query string from the hash route (e.g. React Router's `location.search`). */
  hashSearch?: string;
  /** Top-level query string (e.g. `window.location.search`). */
  windowSearch?: string;
  /** Browser locale (e.g. `navigator.language`). */
  navigatorLanguage?: string;
}

/**
 * Resolves the UI language to use, checking in priority order:
 * 1. `lang` query parameter in the hash route (`#/view?...&lang=pl`)
 * 2. `lang` query parameter in the top-level URL (`/?lang=pl#/view?...`)
 * 3. Browser language (`navigator.language`)
 *
 * Full locale tags (e.g. `de-DE`, `nl_NL`, `en-GB`) are reduced to their
 * primary language subtag. If the resulting language is not supported, English
 * (`'en'`) is returned.
 */
export function resolveLanguage(options: ResolveLanguageOptions): string {
  const rawLocale =
    getLangParam(options.hashSearch) ??
    getLangParam(options.windowSearch) ??
    options.navigatorLanguage;
  const primary = extractPrimaryLanguage(rawLocale);
  if (primary && SUPPORTED_LANGUAGES.has(primary)) {
    return primary;
  }
  return DEFAULT_LANGUAGE;
}

/**
 * Returns the translation messages for the given resolved language, or
 * `undefined` for English (which uses `defaultMessage` strings directly).
 */
export function getMessagesForLanguage(
  language: string,
): {[message_id: string]: string} | undefined {
  return MESSAGES[language];
}

/**
 * Builds a query string from `params`, preserving the `lang` parameter from
 * `currentSearch` if present and not explicitly provided in `params`.
 */
export function buildSearchWithPreservedLang(
  currentSearch: string,
  params: Record<string, string | boolean | number | null | undefined> = {},
): string {
  const nextParams: Record<
    string,
    string | boolean | number | null | undefined
  > = {...params};
  if (nextParams.lang === undefined) {
    const lang = getLangParam(currentSearch);
    if (lang) {
      nextParams.lang = lang;
    }
  }
  const str = queryString.stringify(nextParams, {
    skipNull: true,
    skipEmptyString: false,
  });
  return str ? `?${str}` : '';
}
