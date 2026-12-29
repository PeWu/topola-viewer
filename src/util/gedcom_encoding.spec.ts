import {describe, expect, it} from 'vitest';
import {decodeGedcom} from './gedcom_encoding';

/** Returns a GEDCOM file with the name given as Latin-1 characters. */
function gedcomBytes(encoding: string, name: string): Uint8Array {
  return new Uint8Array(
    Buffer.from(`0 HEAD\n1 CHAR ${encoding}\n1 NAME ${name}\n`, 'latin1'),
  );
}

function decodeName(bytes: Uint8Array): string | undefined {
  return decodeGedcom(bytes).match(/1 NAME (.*)/)?.[1];
}

describe('decodeGedcom()', () => {
  it('decodes ANSEL', () => {
    const name = 'M\xe8uller Fran\xf0cois S\xb2ren \xa1\xe2od\xe2z Wei\xcf';
    expect(decodeName(gedcomBytes('ANSEL', name))).toBe(
      'Müller François Søren Łódź Weiß',
    );
  });

  it('decodes ANSEL letters with two diacritics', () => {
    // Diacritics are stored from top to bottom.
    expect(decodeName(gedcomBytes('ANSEL', '\xe2\xe3a \xe3\xf2e'))).toBe('ấ ệ');
  });

  it('decodes ANSI', () => {
    expect(decodeName(gedcomBytes('ANSI', 'Mu\xf1oz'))).toBe('Muñoz');
  });

  it.each(['UTF-8', 'UTF8'])('keeps invalid bytes marked as %s', (char) => {
    expect(decodeName(gedcomBytes(char, 'Mu\xf1oz'))).toBe('Mu\ufffdoz');
  });

  it('ignores a CHAR tag after the header', () => {
    const text = '0 HEAD\n0 @I1@ INDI\n1 CHAR ANSEL\n1 NAME Mu\xf1oz\n';
    expect(decodeName(new Uint8Array(Buffer.from(text, 'latin1')))).toBe(
      'Muñoz',
    );
  });

  it.each(['UTF-8', 'ANSI', 'ANSEL'])('decodes UTF-8 marked as %s', (char) => {
    const text = `0 HEAD\n1 CHAR ${char}\n1 NAME Skłodowska\n`;
    expect(decodeGedcom(new TextEncoder().encode(text))).toBe(text);
  });

  it.each([true, false])('decodes UTF-16, byte order mark: %s', (hasBom) => {
    const text = '0 HEAD\n1 CHAR UNICODE\n1 NAME Skłodowska\n';
    const littleEndian = Buffer.from(
      (hasBom ? '\ufeff' : '') + text,
      'utf16le',
    );
    const bigEndian = Buffer.from(littleEndian).swap16();
    expect(decodeGedcom(new Uint8Array(littleEndian))).toBe(text);
    expect(decodeGedcom(new Uint8Array(bigEndian))).toBe(text);
  });
});
