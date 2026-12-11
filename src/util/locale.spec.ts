import {describe, expect, it} from 'vitest';
import {
  buildSearchWithPreservedLang,
  DEFAULT_LANGUAGE,
  extractPrimaryLanguage,
  getLangParam,
  getMessagesForLanguage,
  resolveLanguage,
  SUPPORTED_LANGUAGES,
} from './locale';

describe('locale', () => {
  describe('extractPrimaryLanguage', () => {
    it('extracts lowercase primary subtag from simple and full tags', () => {
      expect(extractPrimaryLanguage('pl')).toBe('pl');
      expect(extractPrimaryLanguage('en')).toBe('en');
      expect(extractPrimaryLanguage('de-DE')).toBe('de');
      expect(extractPrimaryLanguage('nl_NL')).toBe('nl');
      expect(extractPrimaryLanguage('en-GB')).toBe('en');
      expect(extractPrimaryLanguage('DE_at')).toBe('de');
      expect(extractPrimaryLanguage('pl_PL.UTF-8')).toBe('pl');
      expect(extractPrimaryLanguage('  fr-CA  ')).toBe('fr');
    });

    it('returns undefined for empty or missing inputs', () => {
      expect(extractPrimaryLanguage(undefined)).toBeUndefined();
      expect(extractPrimaryLanguage(null)).toBeUndefined();
      expect(extractPrimaryLanguage('')).toBeUndefined();
      expect(extractPrimaryLanguage('   ')).toBeUndefined();
    });
  });

  describe('getLangParam', () => {
    it('extracts lang param from search strings with or without leading ?', () => {
      expect(getLangParam('?url=foo&lang=pl')).toBe('pl');
      expect(getLangParam('lang=de-DE&view=relatives')).toBe('de-DE');
      expect(getLangParam('?lang=%20fr%20')).toBe('fr');
    });

    it('returns undefined when lang is absent or blank', () => {
      expect(getLangParam(undefined)).toBeUndefined();
      expect(getLangParam('')).toBeUndefined();
      expect(getLangParam('?url=foo')).toBeUndefined();
      expect(getLangParam('?lang=')).toBeUndefined();
      expect(getLangParam('?lang=%20%20')).toBeUndefined();
    });
  });

  describe('resolveLanguage', () => {
    it('uses hash lang param over windowSearch and navigatorLanguage', () => {
      expect(
        resolveLanguage({
          hashSearch: '?url=test&lang=pl',
          windowSearch: '?lang=de',
          navigatorLanguage: 'fr-FR',
        }),
      ).toBe('pl');
    });

    it('uses top-level windowSearch lang when hash lang is absent', () => {
      expect(
        resolveLanguage({
          hashSearch: '?url=test',
          windowSearch: '?lang=pl',
          navigatorLanguage: 'en-US',
        }),
      ).toBe('pl');
    });

    it('falls back to navigatorLanguage when no lang param is set', () => {
      expect(
        resolveLanguage({
          hashSearch: '?url=test',
          windowSearch: '',
          navigatorLanguage: 'de-DE',
        }),
      ).toBe('de');
    });

    it('falls back to windowSearch or navigatorLanguage when hash lang is blank', () => {
      expect(
        resolveLanguage({
          hashSearch: '?lang=',
          windowSearch: '?lang=sv',
          navigatorLanguage: 'pl-PL',
        }),
      ).toBe('sv');
      expect(
        resolveLanguage({
          hashSearch: '?lang=   ',
          windowSearch: '',
          navigatorLanguage: 'pl-PL',
        }),
      ).toBe('pl');
    });

    it('handles full locale tags including de-DE, nl_NL, en-GB, and en', () => {
      expect(
        resolveLanguage({
          hashSearch: '?lang=de-DE',
          navigatorLanguage: 'en-US',
        }),
      ).toBe('de');
      expect(
        resolveLanguage({
          hashSearch: '?lang=nl_NL',
          navigatorLanguage: 'en-US',
        }),
      ).toBe('nl');
      expect(
        resolveLanguage({
          hashSearch: '?lang=en-GB',
          navigatorLanguage: 'pl-PL',
        }),
      ).toBe('en');
      expect(
        resolveLanguage({
          hashSearch: '?lang=en',
          navigatorLanguage: 'pl-PL',
        }),
      ).toBe('en');
    });

    it('defaults to English for unsupported lang override even when navigatorLanguage is supported', () => {
      expect(
        resolveLanguage({
          hashSearch: '?lang=ja_JP',
          navigatorLanguage: 'pl-PL',
        }),
      ).toBe('en');
      expect(
        resolveLanguage({
          hashSearch: '?lang=xx-YY',
          navigatorLanguage: 'de-DE',
        }),
      ).toBe('en');
    });

    it('defaults to English when navigatorLanguage is unsupported or missing', () => {
      expect(
        resolveLanguage({
          navigatorLanguage: 'ja_JP',
        }),
      ).toBe(DEFAULT_LANGUAGE);
      expect(resolveLanguage({})).toBe(DEFAULT_LANGUAGE);
    });

    it('supports all bundled languages and returns messages for non-English locales', () => {
      for (const lang of SUPPORTED_LANGUAGES) {
        expect(resolveLanguage({hashSearch: `?lang=${lang}`})).toBe(lang);
        if (lang === DEFAULT_LANGUAGE) {
          expect(getMessagesForLanguage(lang)).toBeUndefined();
        } else {
          expect(getMessagesForLanguage(lang)).toBeDefined();
        }
      }
    });
  });

  describe('buildSearchWithPreservedLang', () => {
    it('preserves lang from currentSearch when building new params', () => {
      expect(
        buildSearchWithPreservedLang('?url=old&lang=pl', {file: 'abc'}),
      ).toBe('?file=abc&lang=pl');
      expect(buildSearchWithPreservedLang('?url=old&lang=de-DE')).toBe(
        '?lang=de-DE',
      );
    });

    it('omits lang when currentSearch does not contain it', () => {
      expect(buildSearchWithPreservedLang('?url=old', {file: 'abc'})).toBe(
        '?file=abc',
      );
      expect(buildSearchWithPreservedLang('?url=old')).toBe('');
    });

    it('allows explicit lang override or removal in params', () => {
      expect(
        buildSearchWithPreservedLang('?lang=pl', {url: 'x', lang: 'fr'}),
      ).toBe('?lang=fr&url=x');
      expect(
        buildSearchWithPreservedLang('?lang=pl', {url: 'x', lang: null}),
      ).toBe('?url=x');
    });
  });
});
