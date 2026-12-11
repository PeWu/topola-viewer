import {describe, expect, it} from 'vitest';
import {
  stripLegacyWoffFallback,
  unicodeRangeMatchesCodePoints,
} from './chart_export';

function codePointsOf(text: string): Set<number> {
  const result = new Set<number>();
  for (const ch of text) {
    const cp = ch.codePointAt(0);
    if (cp !== undefined) {
      result.add(cp);
    }
  }
  return result;
}

describe('unicodeRangeMatchesCodePoints', () => {
  it('matches single code points and intervals', () => {
    const cyrillicRange = 'U+0301, U+0400-045F, U+0490-0491, U+2116';
    expect(
      unicodeRangeMatchesCodePoints(cyrillicRange, codePointsOf('Bonifacy')),
    ).toBe(false);
    expect(
      unicodeRangeMatchesCodePoints(cyrillicRange, codePointsOf('Иван')),
    ).toBe(true);
    expect(
      unicodeRangeMatchesCodePoints(cyrillicRange, codePointsOf('№ 1')),
    ).toBe(true);
  });

  it('matches wildcard unicode ranges emitted by CSS minifiers', () => {
    const minifiedLatin = 'U+??,U+131,U+152-153,U+2000-206F';
    expect(
      unicodeRangeMatchesCodePoints(minifiedLatin, codePointsOf('A')),
    ).toBe(true);
    expect(
      unicodeRangeMatchesCodePoints(minifiedLatin, codePointsOf('Иван')),
    ).toBe(false);
    expect(unicodeRangeMatchesCodePoints('U+04??', codePointsOf('Иван'))).toBe(
      true,
    );
  });

  it('falls back to matching when range is empty or malformed', () => {
    expect(unicodeRangeMatchesCodePoints('', codePointsOf('A'))).toBe(true);
    expect(unicodeRangeMatchesCodePoints('invalid', codePointsOf('A'))).toBe(
      true,
    );
  });
});

describe('stripLegacyWoffFallback', () => {
  it('removes legacy woff fallback when woff2 is present', () => {
    const rule =
      "@font-face { font-family: 'Lora'; src: url(./lora-latin-400.woff2) format('woff2'), url(./lora-latin-400.woff) format('woff'); }";
    expect(stripLegacyWoffFallback(rule)).toBe(
      "@font-face { font-family: 'Lora'; src: url(./lora-latin-400.woff2) format('woff2'); }",
    );
  });

  it('leaves rules without woff2 untouched', () => {
    const rule =
      "@font-face { font-family: 'Legacy'; src: url(./legacy.woff) format('woff'); }";
    expect(stripLegacyWoffFallback(rule)).toBe(rule);
  });
});
