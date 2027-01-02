import {afterEach, describe, expect, it, vi} from 'vitest';
import {
  getHostAddressSpace,
  getLocalNetworkPermissionState,
  getUrlAddressSpace,
  isLoopbackHost,
  isRemoteOriginLoadingLocalUrl,
} from './local_url';

describe('local_url', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  describe('isLoopbackHost', () => {
    it('recognizes loopback hostnames and IP addresses', () => {
      expect(isLoopbackHost('localhost')).toBe(true);
      expect(isLoopbackHost('LOCALHOST')).toBe(true);
      expect(isLoopbackHost('sub.localhost')).toBe(true);
      expect(isLoopbackHost('127.0.0.1')).toBe(true);
      expect(isLoopbackHost('127.255.0.1')).toBe(true);
      expect(isLoopbackHost('::1')).toBe(true);
      expect(isLoopbackHost('[::1]')).toBe(true);
      expect(isLoopbackHost('::ffff:7f00:1')).toBe(true);
    });

    it('rejects non-loopback hosts', () => {
      expect(isLoopbackHost('pewu.github.io')).toBe(false);
      expect(isLoopbackHost('127.example.com')).toBe(false);
      expect(isLoopbackHost('127.0.0.256')).toBe(false);
      expect(isLoopbackHost('192.168.1.1')).toBe(false);
      expect(isLoopbackHost('localhost.example.com')).toBe(false);
    });
  });

  describe('getHostAddressSpace', () => {
    it('classifies loopback, local, and public hosts', () => {
      expect(getHostAddressSpace('127.0.0.1')).toBe('loopback');
      expect(getHostAddressSpace('localhost')).toBe('loopback');
      expect(getHostAddressSpace('[::1]')).toBe('loopback');

      expect(getHostAddressSpace('10.0.0.5')).toBe('local');
      expect(getHostAddressSpace('172.16.0.1')).toBe('local');
      expect(getHostAddressSpace('172.31.255.254')).toBe('local');
      expect(getHostAddressSpace('192.168.1.42')).toBe('local');
      expect(getHostAddressSpace('169.254.1.1')).toBe('local');
      expect(getHostAddressSpace('my-nas.local')).toBe('local');
      expect(getHostAddressSpace('[fd12:3456:789a::1]')).toBe('local');
      expect(getHostAddressSpace('[fe80::1]')).toBe('local');

      expect(getHostAddressSpace('pewu.github.io')).toBe('public');
      expect(getHostAddressSpace('172.32.0.1')).toBe('public');
      expect(getHostAddressSpace('fc.example.com')).toBe('public');
      expect(getHostAddressSpace('fe80.example.com')).toBe('public');
    });
  });

  describe('getUrlAddressSpace', () => {
    it('parses HTTP(S) URLs and ignores invalid or relative URLs', () => {
      expect(getUrlAddressSpace('http://127.0.0.1:8156/')).toBe('loopback');
      expect(getUrlAddressSpace('http://192.168.1.10/tree.ged')).toBe('local');
      expect(getUrlAddressSpace('https://example.com/tree.ged')).toBe('public');
      expect(getUrlAddressSpace('my_family.gdz')).toBeUndefined();
      expect(getUrlAddressSpace('file:///tmp/tree.ged')).toBeUndefined();
    });
  });

  describe('isRemoteOriginLoadingLocalUrl', () => {
    const publicPage = {
      hostname: 'pewu.github.io',
      origin: 'https://pewu.github.io',
    };
    const lanPage = {
      hostname: '192.168.1.50',
      origin: 'http://192.168.1.50:8080',
    };
    const loopbackPage = {
      hostname: 'localhost',
      origin: 'http://localhost:3000',
    };

    it('returns true when a public page directly fetches a loopback or LAN URL', () => {
      expect(
        isRemoteOriginLoadingLocalUrl(
          'http://127.0.0.1:8156/',
          false,
          publicPage,
        ),
      ).toBe(true);
      expect(
        isRemoteOriginLoadingLocalUrl(
          'http://localhost:8156/',
          false,
          publicPage,
        ),
      ).toBe(true);
      expect(
        isRemoteOriginLoadingLocalUrl(
          'http://192.168.1.20/tree.ged',
          false,
          publicPage,
        ),
      ).toBe(true);
    });

    it('returns true when a LAN page directly fetches a loopback URL', () => {
      expect(
        isRemoteOriginLoadingLocalUrl('http://127.0.0.1:8156/', false, lanPage),
      ).toBe(true);
    });

    it('returns false when handleCors is true', () => {
      expect(
        isRemoteOriginLoadingLocalUrl(
          'http://127.0.0.1:8156/',
          true,
          publicPage,
        ),
      ).toBe(false);
    });

    it('returns false for same-space, same-origin, public, or relative URLs', () => {
      expect(
        isRemoteOriginLoadingLocalUrl(
          'http://127.0.0.1:8156/',
          false,
          loopbackPage,
        ),
      ).toBe(false);
      expect(
        isRemoteOriginLoadingLocalUrl(
          'http://192.168.1.50:8080/family.gdz',
          false,
          lanPage,
        ),
      ).toBe(false);
      expect(
        isRemoteOriginLoadingLocalUrl(
          'http://192.168.1.99/family.gdz',
          false,
          lanPage,
        ),
      ).toBe(false);
      expect(
        isRemoteOriginLoadingLocalUrl(
          'https://example.com/tree.ged',
          false,
          publicPage,
        ),
      ).toBe(false);
      expect(
        isRemoteOriginLoadingLocalUrl('my_family.gdz', false, publicPage),
      ).toBe(false);
    });
  });

  describe('getLocalNetworkPermissionState', () => {
    it('queries loopback-network first and falls back to local-network-access', async () => {
      const query = vi
        .fn()
        .mockRejectedValueOnce(new TypeError('unsupported'))
        .mockResolvedValueOnce({state: 'prompt'});
      vi.stubGlobal('navigator', {permissions: {query}});

      await expect(getLocalNetworkPermissionState('loopback')).resolves.toBe(
        'prompt',
      );
      expect(query).toHaveBeenNthCalledWith(1, {name: 'loopback-network'});
      expect(query).toHaveBeenNthCalledWith(2, {name: 'local-network-access'});
    });

    it('queries local-network for private LAN targets', async () => {
      const query = vi.fn().mockResolvedValueOnce({state: 'granted'});
      vi.stubGlobal('navigator', {permissions: {query}});

      await expect(getLocalNetworkPermissionState('local')).resolves.toBe(
        'granted',
      );
      expect(query).toHaveBeenCalledWith({name: 'local-network'});
    });

    it('returns undefined when Permissions API is unavailable or unsupported', async () => {
      vi.stubGlobal('navigator', {});
      await expect(getLocalNetworkPermissionState()).resolves.toBeUndefined();

      const query = vi.fn().mockRejectedValue(new TypeError('unsupported'));
      vi.stubGlobal('navigator', {permissions: {query}});
      await expect(getLocalNetworkPermissionState()).resolves.toBeUndefined();
    });
  });
});
