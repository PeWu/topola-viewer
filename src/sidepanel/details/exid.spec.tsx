import {renderToStaticMarkup} from 'react-dom/server';
import {describe, expect, it} from 'vitest';
import {getExidDisplayLines} from './exid';
import {MultilineText} from './multiline-text';

const exidEntry = (id: string, type?: string) => ({
  level: 1,
  pointer: '',
  tag: 'EXID',
  data: id,
  tree: type
    ? [{level: 2, pointer: '', tag: 'TYPE', data: type, tree: []}]
    : [],
});

function renderExid(id: string, type?: string) {
  return renderToStaticMarkup(
    <MultilineText lines={getExidDisplayLines(exidEntry(id, type))} />,
  );
}

describe('getExidDisplayLines()', () => {
  it.each([
    ['https://www.wikitree.com/wiki/', 'Sklodowska-2'],
    ['http://example.org/people/', '123'],
  ])('renders the full URI for %s as a safe external link', (type, id) => {
    const url = type + id;
    const markup = renderExid(id, type);
    expect(markup).toContain(
      `<a href="${url}" target="_blank" rel="noopener noreferrer">${url}</a>`,
    );
  });

  it('renders a non-URI TYPE as visible text without a link', () => {
    const markup = renderExid('123', 'my database');
    expect(markup).toContain('my database: 123');
    expect(markup).not.toContain('<a ');
  });

  it('renders identifiers without TYPE as text without a link', () => {
    const markup = renderExid('123');
    expect(markup).toContain('>123<');
    expect(markup).not.toContain('<a ');
  });

  it('does not create links for non-web URI schemes', () => {
    const markup = renderExid('abc', 'urn:example:');
    expect(markup).toContain('urn:example:abc');
    expect(markup).not.toContain('<a ');
  });
});
