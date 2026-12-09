/**
 * Relative path from this v4 deployment to the v3 deployment.
 * Currently v4 is served under /v4/ and v3 at /; change this to 'v3/' once
 * v4 becomes the default at / and v3 moves to /v3/.
 */
export const V3_RELATIVE_PATH = '../';

/**
 * Computes the URL to the v3 deployment while preserving the current hash
 * route (so an open chart stays open when switching versions).
 */
export function getV3Url(
  currentHref: string,
  relativePath = V3_RELATIVE_PATH,
): string {
  const url = new URL(currentHref);
  let basePath = url.pathname;
  if (basePath.endsWith('/index.html')) {
    basePath = basePath.slice(0, -'index.html'.length);
  } else if (!basePath.endsWith('/')) {
    basePath += '/';
  }
  const target = new URL(relativePath, `${url.origin}${basePath}`);
  target.hash = url.hash;
  return target.toString();
}
