import {describe, expect, it} from 'vitest';
import {getV3Url} from './v4_banner_url';

describe('getV3Url', () => {
  it('resolves v3/ subdirectory on GitHub Pages while preserving hash', () => {
    expect(
      getV3Url(
        'https://pewu.github.io/topola-viewer/#/view?url=https%3A%2F%2Fexample.org%2Ffamily.ged',
      ),
    ).toBe(
      'https://pewu.github.io/topola-viewer/v3/#/view?url=https%3A%2F%2Fexample.org%2Ffamily.ged',
    );
  });

  it('handles root path without a trailing slash', () => {
    expect(getV3Url('https://pewu.github.io/topola-viewer')).toBe(
      'https://pewu.github.io/topola-viewer/v3/',
    );
  });

  it('handles index.html', () => {
    expect(
      getV3Url('https://pewu.github.io/topola-viewer/index.html#/view?indi=I1'),
    ).toBe('https://pewu.github.io/topola-viewer/v3/#/view?indi=I1');
  });

  it('resolves v3/ subdirectory on WikiTree Apps subpath', () => {
    expect(
      getV3Url(
        'https://apps.wikitree.com/apps/wiech13/topola-viewer/#/view?source=wikitree&indi=Sk%C5%82odowska-2',
      ),
    ).toBe(
      'https://apps.wikitree.com/apps/wiech13/topola-viewer/v3/#/view?source=wikitree&indi=Sk%C5%82odowska-2',
    );
  });

  it('supports custom relative paths', () => {
    expect(
      getV3Url(
        'https://pewu.github.io/topola-viewer/v4/#/view?url=https%3A%2F%2Fexample.org%2Ffamily.ged',
        '../',
      ),
    ).toBe(
      'https://pewu.github.io/topola-viewer/#/view?url=https%3A%2F%2Fexample.org%2Ffamily.ged',
    );
  });
});
