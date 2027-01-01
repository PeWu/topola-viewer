import {Blob, Buffer} from 'buffer';
import {zipSync} from 'fflate';
import {readFileSync} from 'fs';
import {afterEach, describe, expect, it, vi} from 'vitest';
import {loadFile, loadFromUrl} from './load_data';

describe('loadFile', () => {
  global.URL.createObjectURL = vi.fn();

  it('loads GEDCOM file', async () => {
    const file = readFileSync('src/datasource/testdata/test.ged');
    const blob = new Blob([file]) as globalThis.Blob;
    const {gedcom, images} = await loadFile(blob);
    // File length may differ between Linux and Windows due to line endings (\n vs \r\n)
    // So, check for a set of values instead of exactly one value
    expect([4549, 4909]).toContain(gedcom.length);
    expect(images).toEqual(new Map());
  });

  it('loads GEDCOM that is not UTF-8', async () => {
    const file = Buffer.from(
      '0 HEAD\n1 CHAR ANSI\n1 NOTE Mu\xf1oz\n',
      'latin1',
    );
    const plain = new Blob([file]) as globalThis.Blob;
    const zip = new Blob([
      Buffer.from(zipSync({'test.ged': new Uint8Array(file)})),
    ]) as globalThis.Blob;
    expect((await loadFile(plain)).gedcom).toContain('1 NOTE Muñoz');
    expect((await loadFile(zip)).gedcom).toContain('1 NOTE Muñoz');
  });

  it('loads GEDZIP file', async () => {
    const file = zipSync({
      'test.ged': readFileSync('src/datasource/testdata/test.ged'),
      'topola.jpg': readFileSync('src/datasource/testdata/topola.jpg'),
    });
    const blob = new Blob([Buffer.from(file)]) as globalThis.Blob;
    const {gedcom, images} = await loadFile(blob);
    expect([4549, 4909]).toContain(gedcom.length);
    expect(images.size).toBe(1);
  });

  it('loads non-ASCII file names from GEDZIP without the UTF-8 flag', async () => {
    const file = Buffer.from(
      zipSync({
        'test.ged': readFileSync('src/datasource/testdata/test.ged'),
        'bilder/Åsa.jpg': readFileSync('src/datasource/testdata/topola.jpg'),
      }),
    );
    // Clear the UTF-8 flag (bit 11) in local and central directory headers,
    // like zip tools that write UTF-8 names without setting it
    // (e.g. macOS Finder "Compress").
    for (let i = 0; i + 4 <= file.length; i++) {
      const signature = file.readUInt32LE(i);
      const flagOffset =
        signature === 0x04034b50 ? 6 : signature === 0x02014b50 ? 8 : 0;
      if (flagOffset) {
        file.writeUInt16LE(
          file.readUInt16LE(i + flagOffset) & ~0x800,
          i + flagOffset,
        );
      }
    }
    const blob = new Blob([file]) as globalThis.Blob;
    const {images} = await loadFile(blob);
    expect(Array.from(images.keys())).toEqual(['bilder/åsa.jpg']);
  });
});

describe('loadFromUrl', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('resolves relative image paths against the GEDCOM directory', async () => {
    const gedcom = [
      '0 HEAD',
      '1 GEDC',
      '2 VERS 5.5.1',
      '0 @I1@ INDI',
      '1 NAME John /Doe/',
      '1 SEX M',
      '1 OBJE',
      '2 FORM jpg',
      '2 FILE pics/photo.jpg',
      '1 FAMS @F1@',
      '0 @F1@ FAM',
      '1 HUSB @I1@',
      '0 TRLR',
    ].join('\n');
    const blob = new Blob([gedcom]) as unknown as globalThis.Blob;
    vi.stubGlobal('window', {
      fetch: vi.fn(async () => ({
        status: 200,
        statusText: 'OK',
        blob: async () => blob,
      })),
      location: {href: 'https://viewer.example/view'},
    });
    vi.stubGlobal('sessionStorage', {
      getItem: () => null,
      setItem: vi.fn(),
    });

    const data = await loadFromUrl('https://grandafamilio.ru/f/my.ged', false);
    expect(data.chartData.indis[0].images?.[0]?.url).toBe(
      'https://grandafamilio.ru/f/pics/photo.jpg',
    );
    expect(data.imageBaseUrl).toBe('https://grandafamilio.ru/f/');
  });
});
