/** ANSEL characters that stand on their own. */
const ANSEL_CHARACTERS = new Map<number, string>([
  [0xa1, 'Ł'],
  [0xa2, 'Ø'],
  [0xa3, 'Đ'],
  [0xa4, 'Þ'],
  [0xa5, 'Æ'],
  [0xa6, 'Œ'],
  [0xa7, 'ʹ'],
  [0xa8, '·'],
  [0xa9, '♭'],
  [0xaa, '®'],
  [0xab, '±'],
  [0xac, 'Ơ'],
  [0xad, 'Ư'],
  [0xae, 'ʼ'],
  [0xb0, 'ʻ'],
  [0xb1, 'ł'],
  [0xb2, 'ø'],
  [0xb3, 'đ'],
  [0xb4, 'þ'],
  [0xb5, 'æ'],
  [0xb6, 'œ'],
  [0xb7, 'ʺ'],
  [0xb8, 'ı'],
  [0xb9, '£'],
  [0xba, 'ð'],
  [0xbc, 'ơ'],
  [0xbd, 'ư'],
  [0xbe, '□'],
  [0xbf, '■'],
  [0xc0, '°'],
  [0xc1, 'ℓ'],
  [0xc2, '℗'],
  [0xc3, '©'],
  [0xc4, '♯'],
  [0xc5, '¿'],
  [0xc6, '¡'],
  // The ANSEL standard has ß at C7, the GEDCOM standard at CF.
  [0xc7, 'ß'],
  [0xcd, 'e'],
  [0xce, 'o'],
  [0xcf, 'ß'],
]);

/** ANSEL diacritics. They come before the letter that they belong to. */
const ANSEL_DIACRITICS = new Map<number, string>([
  [0xe0, '\u0309'], // hook above
  [0xe1, '\u0300'], // grave
  [0xe2, '\u0301'], // acute
  [0xe3, '\u0302'], // circumflex
  [0xe4, '\u0303'], // tilde
  [0xe5, '\u0304'], // macron
  [0xe6, '\u0306'], // breve
  [0xe7, '\u0307'], // dot above
  [0xe8, '\u0308'], // diaeresis
  [0xe9, '\u030c'], // caron
  [0xea, '\u030a'], // ring above
  [0xeb, '\ufe20'], // ligature, left half
  [0xec, '\ufe21'], // ligature, right half
  [0xed, '\u0315'], // comma above right
  [0xee, '\u030b'], // double acute
  [0xef, '\u0310'], // candrabindu
  [0xf0, '\u0327'], // cedilla
  [0xf1, '\u0328'], // ogonek
  [0xf2, '\u0323'], // dot below
  [0xf3, '\u0324'], // diaeresis below
  [0xf4, '\u0325'], // ring below
  [0xf5, '\u0333'], // double underscore
  [0xf6, '\u0332'], // underscore
  [0xf7, '\u0326'], // comma below
  [0xf8, '\u031c'], // left half ring below
  [0xf9, '\u032e'], // breve below
  [0xfa, '\ufe22'], // double tilde, left half
  [0xfb, '\ufe23'], // double tilde, right half
  [0xfc, '\u0338'], // long solidus overlay
  [0xfe, '\u0313'], // comma above
]);

const ASCII_DECODER = new TextDecoder('utf-8');

function decodeAnsel(bytes: Uint8Array): string {
  const chunks: string[] = [];
  let start = 0;
  let diacritics = '';
  for (let i = 0; i < bytes.length; i++) {
    const byte = bytes[i];
    // Runs of ASCII are decoded together, because most of a file is ASCII.
    if (byte < 0x80 && !diacritics) {
      continue;
    }
    if (i > start) {
      chunks.push(ASCII_DECODER.decode(bytes.subarray(start, i)));
    }
    start = i + 1;

    const diacritic = ANSEL_DIACRITICS.get(byte);
    if (diacritic) {
      // The diacritic closest to the letter comes last in ANSEL and first in
      // Unicode.
      diacritics = diacritic + diacritics;
      continue;
    }
    const character =
      byte < 0x80
        ? String.fromCharCode(byte)
        : ANSEL_CHARACTERS.get(byte) || '\ufffd';
    chunks.push(
      (byte < 0x20 ? diacritics + character : character + diacritics).normalize(
        'NFC',
      ),
    );
    diacritics = '';
  }
  chunks.push(ASCII_DECODER.decode(bytes.subarray(start)));
  chunks.push(diacritics.normalize('NFC'));
  return chunks.join('');
}

/** Returns the value of the CHAR tag in the header, e.g. "ANSEL". */
function getDeclaredEncoding(bytes: Uint8Array): string | undefined {
  const start = new TextDecoder('windows-1252')
    .decode(bytes.subarray(0, 65536))
    .trimStart();
  const headerEnd = start.search(/[\r\n]+\s*0\s/);
  const header = headerEnd === -1 ? start : start.slice(0, headerEnd);
  return header.match(/^\s*1\s+CHAR\s+(\S+)/m)?.[1].toUpperCase();
}

/**
 * Decodes the contents of a GEDCOM file.
 *
 * Files that are valid UTF-8 are read as UTF-8, whatever their header says,
 * because the CHAR tag is often wrong. Other files are UTF-16, ANSEL (the
 * default encoding of GEDCOM 5.5) or "ANSI", the Windows Western code page.
 */
export function decodeGedcom(bytes: Uint8Array): string {
  // A GEDCOM file starts with "0". One of the bytes is zero in UTF-16.
  if (
    (bytes[0] === 0xff && bytes[1] === 0xfe) ||
    (bytes[0] && bytes[1] === 0)
  ) {
    return new TextDecoder('utf-16le').decode(bytes);
  }
  if (
    (bytes[0] === 0xfe && bytes[1] === 0xff) ||
    (bytes[0] === 0 && bytes[1])
  ) {
    return new TextDecoder('utf-16be').decode(bytes);
  }
  try {
    return new TextDecoder('utf-8', {fatal: true}).decode(bytes);
  } catch {
    // Not UTF-8.
  }
  switch (getDeclaredEncoding(bytes)) {
    case 'ANSEL':
      return decodeAnsel(bytes);
    case 'UTF-8':
    case 'UTF8':
      return new TextDecoder('utf-8').decode(bytes);
    default:
      return new TextDecoder('windows-1252').decode(bytes);
  }
}
