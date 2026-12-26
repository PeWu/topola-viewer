import {MantineProvider} from '@mantine/core';
import {renderToStaticMarkup} from 'react-dom/server';
import {IntlProvider} from 'react-intl';
import {describe, expect, it} from 'vitest';
import {ChartColors} from '../sidepanel/config/config';
import {ChartKeyContent, findLineKinds, LineKind} from './chart_key';

function render(kinds: LineKind[], colors = ChartColors.NO_COLOR) {
  return renderToStaticMarkup(
    <MantineProvider>
      <IntlProvider locale="en">
        <ChartKeyContent kinds={kinds} colors={colors} />
      </IntlProvider>
    </MantineProvider>,
  );
}

describe('findLineKinds', () => {
  it('returns the kinds of lines in the chart', () => {
    const present = ['.link.additional-marriage', '.link.quay-1'];
    const root = {
      querySelector: (selector: string) =>
        present.some((part) => selector.includes(part))
          ? ({} as Element)
          : null,
    };
    expect(findLineKinds(root)).toEqual(['marriage', 'quay1']);
  });
});

describe('ChartKeyContent', () => {
  it('only explains the lines in the chart', () => {
    const html = render(['marriage']);
    expect(html).toContain('another partner');
    expect(html).not.toContain('source');
    expect(html).not.toContain('colour');
  });

  it('explains source quality and colours', () => {
    const html = render(['quay2'], ChartColors.COLOR_BY_GENERATION);
    expect(html).toContain('Secondary source');
    expect(html).toContain('QUAY');
    expect(html).toContain('same generation');
    expect(render([], ChartColors.COLOR_BY_SEX)).toContain('sex');
  });
});
