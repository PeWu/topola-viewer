export type AddressSpace = 'loopback' | 'local' | 'public';

const ADDRESS_SPACE_RANK: Record<AddressSpace, number> = {
  loopback: 0,
  local: 1,
  public: 2,
};

const IPV4_LOOPBACK_RE = /^127(?:\.(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)){3}$/;
const IPV4_PRIVATE_RE =
  /^(?:10(?:\.(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)){3}|172\.(?:1[6-9]|2\d|3[01])(?:\.(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)){2}|192\.168(?:\.(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)){2}|169\.254(?:\.(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)){2})$/;
const IPV6_MAPPED_LOOPBACK_RE = /^::ffff:7f[0-9a-f]{2}:[0-9a-f]{1,4}$/;
const IPV6_PRIVATE_RE = /^(?:f[cd][0-9a-f]{2}:|fe[89ab][0-9a-f]:)/;

function normalizeHostname(hostname: string): string {
  return hostname
    .trim()
    .toLowerCase()
    .replace(/^\[|\]$/g, '');
}

/** Returns true if hostname refers to a loopback address (localhost, 127.0.0.0/8, ::1). */
export function isLoopbackHost(hostname: string): boolean {
  const h = normalizeHostname(hostname);
  return (
    h === 'localhost' ||
    h.endsWith('.localhost') ||
    h === '::1' ||
    h === '0:0:0:0:0:0:0:1' ||
    IPV4_LOOPBACK_RE.test(h) ||
    IPV6_MAPPED_LOOPBACK_RE.test(h)
  );
}

/** Classifies a hostname into Chromium's Local Network Access address spaces. */
export function getHostAddressSpace(hostname: string): AddressSpace {
  const h = normalizeHostname(hostname);
  if (isLoopbackHost(h)) {
    return 'loopback';
  }
  if (
    h.endsWith('.local') ||
    IPV4_PRIVATE_RE.test(h) ||
    (h.includes(':') && IPV6_PRIVATE_RE.test(h))
  ) {
    return 'local';
  }
  return 'public';
}

/** Returns the address space of an absolute HTTP(S) URL, or undefined if invalid/relative. */
export function getUrlAddressSpace(rawUrl: string): AddressSpace | undefined {
  try {
    const parsed = new URL(rawUrl.trim());
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return undefined;
    }
    return getHostAddressSpace(parsed.hostname);
  } catch {
    return undefined;
  }
}

/**
 * Returns true when a direct fetch (`handleCors === false`) targets a more-private
 * address space than the current page (e.g. a public page fetching `127.0.0.1`
 * from Gramps), which triggers Chromium's Local Network Access permission prompt.
 */
export function isRemoteOriginLoadingLocalUrl(
  rawUrl: string,
  handleCors: boolean,
  pageLocation?: Pick<Location, 'hostname' | 'origin'>,
): boolean {
  if (handleCors) {
    return false;
  }
  let parsed: URL;
  try {
    parsed = new URL(rawUrl.trim());
  } catch {
    return false;
  }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    return false;
  }
  const loc =
    pageLocation ??
    (typeof window !== 'undefined' ? window.location : undefined);
  if (!loc || !loc.hostname) {
    return false;
  }
  if (loc.origin && parsed.origin === loc.origin) {
    return false;
  }
  const targetSpace = getHostAddressSpace(parsed.hostname);
  const pageSpace = getHostAddressSpace(loc.hostname);
  return ADDRESS_SPACE_RANK[targetSpace] < ADDRESS_SPACE_RANK[pageSpace];
}

/**
 * Queries the browser's Local Network Access permission state if supported.
 * Returns undefined when the browser does not expose these permission descriptors.
 */
export async function getLocalNetworkPermissionState(
  targetSpace: AddressSpace = 'loopback',
): Promise<PermissionState | undefined> {
  if (
    typeof navigator === 'undefined' ||
    !navigator.permissions ||
    typeof navigator.permissions.query !== 'function'
  ) {
    return undefined;
  }
  const permissionNames =
    targetSpace === 'local'
      ? ['local-network', 'local-network-access']
      : ['loopback-network', 'local-network-access'];
  for (const name of permissionNames) {
    try {
      const status = await navigator.permissions.query({
        name: name as PermissionName,
      });
      return status.state;
    } catch {
      // Permission descriptor unsupported in this browser; try next.
    }
  }
  return undefined;
}
