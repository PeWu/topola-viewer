# Relative Media Paths for URL-Loaded Trees

## Problem

GEDCOM exports commonly reference media files using paths relative to the folder
that contains the GEDCOM file, for example:

```
1 OBJE
2 FORM jpg
2 FILE pics/7c410cc3b7bf62f0189debecb679cc15.jpg
```

When such a GEDCOM file is loaded from a URL (via `?url=`, `VITE_STATIC_URL`, or
the `topola-static-url` meta tag), the viewer used to pass the `FILE` value
directly to the browser. Since relative paths are not considered browser
loadable, the image was dropped from the chart data and shown as "File not
uploaded" in the details panel. Only full `http(s)://` URLs and GEDZIP archives
with an `images` map worked.

Hosting a tree as a plain folder (`tree/my.ged` together with
`tree/pics/photo.jpg`) therefore did not display any photos unless the GEDCOM
was packaged into a `.gdz` archive or every `FILE` entry was manually rewritten
to an absolute URL.

The goal is to make hosted trees work as self-contained bundles: moving a folder
with the GEDCOM and its `pics/` directory to any path or host should keep the
photos working, without changing the raw GEDCOM data or breaking uploaded GEDZIP
images.

## Technical Plan

1. **Track the image base URL.** `TopolaData` gains an optional `imageBaseUrl`
   containing the directory of the GEDCOM file that was loaded from a URL (e.g.
   `https://example.org/tree/` for `https://example.org/tree/my.ged`).
2. **Compute it at load time.** `loadFromUrl` derives the base with
   `new URL('.', new URL(url, window.location.href)).href` and passes it through
   `loadAndPrepareFile` → `prepareData` → `convertGedcom`.
3. **Resolve chart data images.** `convertGedcom` stores `imageBaseUrl` in the
   returned `TopolaData` and passes it to `filterImages`, so person photos in
   `chartData` are resolved by `resolveFileUrl(url, images, imageBaseUrl)`.
4. **Resolve display URLs.** `resolveFileUrl` accepts an optional
   `imageBaseUrl`. Resolution order:
   - full URLs (`http:`, `https:`, `blob:`, `data:`, protocol-relative `//`)
     pass through unchanged;
   - paths found in the uploaded `images` map (GEDZIP) are mapped to their
     `blob:` URL as before, keeping priority over the base URL;
   - other paths are resolved against `imageBaseUrl` via `new URL(...)`:
     relative paths (`pics/photo.jpg`) resolve against the GEDCOM directory and
     root-relative paths (`/pics/photo.jpg`) resolve against the site root;
   - Windows paths (`C:/...`) are not resolved.
5. **Pass the base to the side panel.** `SidePanel` passes `imageBaseUrl` to
   `Details` and `Events`, which forward it to `resolveFileUrl` when rendering
   person photos, event images, and attached files.
6. **Keep raw entries intact.** GEDCOM entries are not modified. Resolution
   happens at display time, so raw GEDCOM views, exports, and metadata keep
   their original `FILE` values.
7. **Tests.**
   - `resolveFileUrl` unit tests for relative, backslash, root-relative,
     absolute, and Windows paths, plus `images` map priority;
   - `convertGedcom` test asserting chart data is resolved while the raw GEDCOM
     entry retains the relative path and `imageBaseUrl` is returned;
   - `loadFromUrl` test verifying the base URL is derived from the GEDCOM URL's
     directory.

## Usage

Place the GEDCOM and its media folder together on the host:

```
tree/
├── my.ged
└── pics/
    └── 7c410cc3b7bf62f0189debecb679cc15.jpg
```

Then point the viewer at `https://example.org/tree/my.ged`. Absolute URLs and
root-relative paths in `FILE` entries keep working as before, and the app itself
can be served from any path (its location does not affect media resolution).

## Alternatives Considered

### 1. Rewriting `FILE` entries in the parsed GEDCOM data

We considered replacing relative paths with absolute URLs directly in the parsed
`GedcomData` tree right after parsing.

- **Why Rejected**: `GedcomData` is designed to be a raw representation of the
  GEDCOM file (see
  [UPLOADED_IMAGES_IN_DETAILS.md](UPLOADED_IMAGES_IN_DETAILS.md)). Mutating it
  changes raw tag data that other features rely on and makes the behavior harder
  to reason about. Resolving at display time keeps the raw entries untouched.

### 2. Fetching each image and mapping it to a `blob:` URL

We considered downloading all images referenced by the GEDCOM into blob URLs
before rendering, reusing the GEDZIP `images` map.

- **Why Rejected**: A typical tree may reference hundreds of photos (623 images
  / ~230 MB in the sample data). Fetching all of them up front is slow,
  duplicates memory, and bypasses browser caching. Direct absolute URLs let the
  browser load images lazily and cache them normally.

### 3. Resolving relative paths against the site origin only

We consider the alternative of always resolving relative paths
(`pics/photo.jpg`) against the site root (`origin`), independent of the GEDCOM
location.

- **Why Rejected**: It ties the tree to the hosting layout. A GEDCOM stored in
  `/f/my.ged` would look for photos in `/pics/`, so moving the tree folder or
  deploying it under a subdirectory would require moving files on the server.
  Resolving against the GEDCOM directory keeps the tree and its media portable;
  explicit root-relative paths (`/pics/photo.jpg`) still resolve to the site
  root.

### 4. Selecting between the GEDCOM directory and the site root with probing

We considered trying the GEDCOM directory first and falling back to the site
root (or vice versa) using `fetch(HEAD)` or `<img>` `onerror` handlers.

- **Why Rejected**: It adds async probing or error-handling logic to every
  consumer (chart SVG, details, exports) and makes behavior depend on network
  races. One deterministic base is predictable and matches how the tree is
  stored: the GEDCOM and its `pics/` folder belong together.
