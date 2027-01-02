import {Blob, Buffer} from 'buffer';
import {zipSync} from 'fflate';
import {readFileSync} from 'fs';
import {afterEach, describe, expect, it, vi} from 'vitest';
import {TopolaError} from '../util/error';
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

describe('loadFromUrl local network errors', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  function stubBrowserEnv(options: {
    hostname: string;
    origin: string;
    permissionState?: PermissionState;
  }) {
    const fetchMock = vi
      .fn()
      .mockRejectedValue(new TypeError('Failed to fetch'));
    vi.stubGlobal('sessionStorage', {
      getItem: vi.fn().mockReturnValue(null),
      setItem: vi.fn(),
    });
    vi.stubGlobal('window', {
      location: {hostname: options.hostname, origin: options.origin},
      fetch: fetchMock,
    });
    if (options.permissionState) {
      vi.stubGlobal('navigator', {
        permissions: {
          query: vi.fn().mockResolvedValue({state: options.permissionState}),
        },
      });
    } else {
      vi.stubGlobal('navigator', {});
    }
    return fetchMock;
  }

  it('throws LOCAL_NETWORK_PERMISSION_DENIED when loopback permission is denied', async () => {
    stubBrowserEnv({
      hostname: 'pewu.github.io',
      origin: 'https://pewu.github.io',
      permissionState: 'denied',
    });

    await expect(
      loadFromUrl('http://127.0.0.1:8156/', false),
    ).rejects.toMatchObject({
      code: 'LOCAL_NETWORK_PERMISSION_DENIED',
    });
    await expect(
      loadFromUrl('http://127.0.0.1:8156/', false),
    ).rejects.toBeInstanceOf(TopolaError);
  });

  it('throws LOCAL_SERVER_UNREACHABLE when loopback fetch fails without denied permission', async () => {
    stubBrowserEnv({
      hostname: 'pewu.github.io',
      origin: 'https://pewu.github.io',
    });

    await expect(
      loadFromUrl('http://127.0.0.1:8156/', false),
    ).rejects.toMatchObject({
      code: 'LOCAL_SERVER_UNREACHABLE',
    });
  });

  it('rethrows original error for remote URLs or from loopback origins', async () => {
    stubBrowserEnv({
      hostname: 'pewu.github.io',
      origin: 'https://pewu.github.io',
      permissionState: 'denied',
    });
    await expect(
      loadFromUrl('https://example.com/tree.ged', false),
    ).rejects.toThrow('Failed to fetch');

    stubBrowserEnv({
      hostname: 'localhost',
      origin: 'http://localhost:3000',
      permissionState: 'denied',
    });
    await expect(loadFromUrl('http://127.0.0.1:8156/', false)).rejects.toThrow(
      'Failed to fetch',
    );
  });
});
