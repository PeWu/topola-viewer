import {GedcomEntry} from 'parse-gedcom';
import {createIntl, createIntlCache} from 'react-intl';
import {describe, expect, it} from 'vitest';
import {
  appendExportFooter,
  EXPORT_FOOTER_HEIGHT,
  formatExportFooter,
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

describe('formatExportFooter', () => {
  const intl = createIntl(
    {locale: 'en-US', messages: {}, onError: () => undefined},
    createIntlCache(),
  );
  const fixedNow = new Date(2026, 11, 24, 13, 22, 0);

  it('formats generation timestamp only when HEAD.DATE is missing', () => {
    const text = formatExportFooter(intl, {now: fixedNow});
    expect(text).toContain('Generated on:');
    expect(text).toContain('2026');
    expect(text).not.toContain('Data updated:');
  });

  it('includes formatted GEDCOM HEAD.DATE when present', () => {
    const head: GedcomEntry = {
      level: 0,
      pointer: '',
      tag: 'HEAD',
      data: '',
      tree: [
        {
          level: 1,
          pointer: '',
          tag: 'DATE',
          data: '10 DEC 2026',
          tree: [],
        },
      ],
    };
    const text = formatExportFooter(intl, {now: fixedNow, head});
    expect(text).toContain('Generated on:');
    expect(text).toContain(' | Data updated: December 10, 2026');
  });

  it('omits data updated when HEAD.DATE is empty', () => {
    const head: GedcomEntry = {
      level: 0,
      pointer: '',
      tag: 'HEAD',
      data: '',
      tree: [{level: 1, pointer: '', tag: 'DATE', data: '', tree: []}],
    };
    const text = formatExportFooter(intl, {now: fixedNow, head});
    expect(text).not.toContain('Data updated:');
  });
});

describe('appendExportFooter', () => {
  function createMockSvg(width: number, height: number) {
    const attributes = new Map<string, string>([
      ['width', String(width)],
      ['height', String(height)],
    ]);
    const children: Array<{
      tag: string;
      attributes: Map<string, string>;
      textContent: string | null;
    }> = [];
    const svg = {
      setAttribute: (name: string, value: string) =>
        attributes.set(name, value),
      getAttribute: (name: string) => attributes.get(name) ?? null,
      appendChild: (child: (typeof children)[number]) => {
        children.push(child);
        return child;
      },
      ownerDocument: {
        createElementNS: (_ns: string, tag: string) => {
          const childAttrs = new Map<string, string>();
          return {
            tag,
            attributes: childAttrs,
            textContent: null as string | null,
            setAttribute: (name: string, value: string) =>
              childAttrs.set(name, value),
          };
        },
      },
    };
    return {svg: svg as unknown as Element, attributes, children};
  }

  it('expands SVG height and appends footer text in the bottom band', () => {
    const {svg, attributes, children} = createMockSvg(800, 400);
    const result = appendExportFooter(
      svg,
      800,
      400,
      'Generated on: Dec 24, 2026',
      'Roboto, sans-serif',
    );
    expect(result).toEqual({width: 800, height: 400 + EXPORT_FOOTER_HEIGHT});
    expect(attributes.get('width')).toBe('800');
    expect(attributes.get('height')).toBe(String(400 + EXPORT_FOOTER_HEIGHT));
    expect(children).toHaveLength(1);
    expect(children[0].tag).toBe('text');
    expect(children[0].textContent).toBe('Generated on: Dec 24, 2026');
    expect(children[0].attributes.get('class')).toBe('export-footer');
    expect(children[0].attributes.get('y')).toBe(
      String(400 + EXPORT_FOOTER_HEIGHT / 2),
    );
    expect(children[0].attributes.get('font-family')).toBe(
      'Roboto, sans-serif',
    );
  });

  it('widens very narrow SVGs so the footer text is not clipped', () => {
    const {svg, attributes} = createMockSvg(120, 200);
    const footer =
      'Generated on: Dec 24, 2026, 1:22 PM | Data updated: Dec 10, 2026';
    const result = appendExportFooter(svg, 120, 200, footer);
    expect(result.width).toBeGreaterThan(120);
    expect(attributes.get('width')).toBe(String(result.width));
    expect(result.height).toBe(200 + EXPORT_FOOTER_HEIGHT);
  });
});
