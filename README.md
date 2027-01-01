# Topola Genealogy Viewer

[![Node.js CI](https://github.com/PeWu/topola-viewer/actions/workflows/node.js.yml/badge.svg)](https://github.com/PeWu/topola-viewer/actions/workflows/node.js.yml)

View your genealogy data using an interactive chart.

Website: https://pewu.github.io/topola-viewer

<p align="center">
  <a href="https://apps.wikitree.com/apps/wiech13/topola-viewer/#/view?indi=Wojtyla-13&source=wikitree">
    <img src="screenshot.png" width="320" alt="screenshot">
  </a>
</p>

If you find this project useful, consider buying me a coffee.

<a href="https://www.buymeacoffee.com/pewu">
  <img src="https://cdn.buymeacoffee.com/buttons/v2/default-yellow.png" alt="buy me a coffee" height="41">
</a>

## Features

- Hourglass chart
- All relatives chart
- Click on a person to focus
- Open standard GEDCOM files you can export from any genealogy application
- Load from URL (just point to a GEDCOM file on the Web)
- Privacy – your files do not leave your computer
- Print the whole genealogy tree
- Export to PDF, PNG, SVG
- Side panel with details
- Configuration options
- Permalinks when loading from URL
- Cool transition animations

[Changelog](CHANGELOG.md)

## Examples

Here is an example from the Web:

- [J. F. Kennedy](https://pewu.github.io/topola-viewer/#/view?url=https%3A%2F%2Fchronoplexsoftware.com%2Fmyfamilytree%2Fsamples%2FThe%2520Kennedy%2520Family.gdz)
  (from
  [chronoplexsoftware.com](https://chronoplexsoftware.com/myfamilytree/samples/))
- [Shakespeare](https://pewu.github.io/topola-viewer/#/view?url=https%3A%2F%2Fwebtreeprint.com%2Ftp_downloader.php%3Fpath%3Dfamous_gedcoms%2Fshakespeare.ged%26file%3Dshakespeare.ged)
  (from [webtreeprint.com](https://webtreeprint.com/tp_famous_gedcoms.php))
- [Maria Skłodowska-Curie](https://apps.wikitree.com/apps/wiech13/topola-viewer/#/view?indi=Sk%C5%82odowska-2&source=wikitree)
  (from [WikiTree](https://www.wikitree.com/wiki/Sk%C5%82odowska-2))

If you have data in a genealogy database, you can export your data in GEDCOM
format and load it using the "Load from file" menu.

## Supported file formats

Topola Genealogy Viewer supports the following file formats:

- **`.ged`** – Standard GEDCOM file containing genealogical data.
- **`.gdz`** / **`.gedzip`** / **`.zip`** – A ZIP archive that bundles a GEDCOM
  file together with associated media (photos, documents). This is useful when
  your family tree references image files and you want them to display in the
  chart.

### GEDZIP archives

A `.gdz` file is a standard ZIP archive. When you load one, Topola Viewer
automatically unzips it in the browser (your data never leaves your computer),
finds the first `.ged` file inside and uses it as the genealogy data, and treats
all other files as images. Image file paths are normalized (backslashes
converted to forward slashes, case lowered) so they match the references in the
GEDCOM.

To create a `.gdz` archive, place your `.ged` file and image files (e.g. in a
`photos/` folder) into a directory and zip them together:

```bash
zip -r family.gdz family.ged photos/
```

The resulting `family.gdz` file can be loaded via "Load from file", loaded from
a URL, or mounted into a Docker container (see
[Docker Container Deployment](#docker-container-deployment)).

### Images for trees loaded from a URL

When a `.ged` file is loaded from a URL (through the `url` parameter,
`VITE_STATIC_URL`, or the `topola-static-url` meta tag), relative `FILE` paths
such as `pics/photo.jpg` are resolved against the directory containing the
GEDCOM file. Place the GEDCOM and its media folder together, for example:

```
tree/
├── my.ged
└── pics/
    └── photo.jpg
```

Root-relative paths like `/pics/photo.jpg` resolve against the site root, and
absolute `http(s)://` URLs are used as-is. The location of the viewer itself
does not affect how photos are resolved.

## Integrations

Topola Genealogy Viewer is being integrated into more and more Web and desktop
applications. Here are the current integrations:

### Gramps

To view your [Gramps](https://gramps-project.org/) data in Topola Genealogy
Viewer, install
[_Interactive Family Tree_](https://gramps-project.org/wiki/index.php/Interactive_Family_Tree)
plugin from the Gramps plugin manager. The plugin will add a _Tools->Analysis
and Exploration->Interactive Family Tree_ menu item to Gramps.

Source code: https://github.com/gramps-project/addons-source/tree/master/Topola

### Webtrees

Embed Topola Genealogy Viewer in your [Webtrees](https://www.webtrees.net/)
installation with the
[Topola interactive tree addon](https://webtrees.net/download/modules#simple-auto-login---by-fanningert---20---website).

Source code: https://github.com/PeWu/topola-webtrees

### WikiTree

You can browse the [WikiTree](https://www.wikitree.com/) genealogy tree using
Topola Genealogy Viewer. On a WikiTree profile page go to the _Family Tree &
Tools_ tab and click the _Dynamic Tree by Topola_ link.

Example:
[Stephen Hawking](https://apps.wikitree.com/apps/wiech13/topola-viewer/#/view?source=wikitree&standalone=false&indi=Hawking-7)

Topola Genealogy Viewer is hosted on
[apps.wikitree.com](https://apps.wikitree.com/apps/wiech13/topola-viewer) to
benefit from the ability of being logged in to the WikiTree API.

## Running locally

```
npm install
npm start
```

## Self-hosting

You can host Topola Genealogy Viewer on your own server. There are no specific
requirements for the hosting server. There is no code that is executed on the
server side. The server only hosts the application files and whole application
runs in the browser.

You can build Topola Genealogy Viewer from source code or take a ready-to-deploy
package.

### Bulid your own

Here are the commands to build the application:

```
git clone https://github.com/PeWu/topola-viewer.git
cd topola-viewer
npm install
npm run build
```

Now, take the contents of the `dist/` folder and host it on your own server.

### Use an existing package

Download the following file, unpack it and upload the contents to your server:
https://github.com/PeWu/topola-viewer/archive/refs/heads/gh-pages.zip

These are the exact files that are hosted on GitHub pages.

### Build for your own data only

You can run Topola Viewer in a "single tree mode" that displays only the GEDCOM
you specify. Specify the URL to a GEDCOM file in the `VITE_STATIC_URL`
environment variable when building and running the application.

Run locally with the specified data URL:

```shell
VITE_STATIC_URL=https://example.org/sample.ged npm start
```

<details>
<summary>For Windows CMD:</summary>

```cmd
set VITE_STATIC_URL=https://example.org/sample.ged && npm run build
```

</details>

Build with the specified data URL:

```shell
VITE_STATIC_URL=https://example.org/sample.ged npm run build
```

<details>
<summary>For Windows CMD:</summary>

```cmd
set VITE_STATIC_URL=https://example.org/sample.ged && npm run build
```

</details>

The `dist/` folder will contain files that can be hosted on a Web server.

### Build without Google Analytics

Set `VITE_GOOGLE_ANALYTICS=false` to exclude Google Analytics from the build
output. This will remove the external JavaScript dependency.

```shell
VITE_GOOGLE_ANALYTICS=false npm run build
```

<details>
<summary>For Windows CMD:</summary>

```cmd
set VITE_GOOGLE_ANALYTICS=false && npm run build
```

</details>

This may be combined with the other build environment variables described above.

### Alternative build

The [topola-webpack](https://github.com/develancer/topola-webpack) tool can
build a Topola Genealogy Viewer package bundled together with a GEDCOM file.

## Docker Container Deployment

Topola Viewer can be run locally or deployed to standard cloud environments
using Docker and Docker Compose.

### Running with Docker Compose

To pull and run the official published image
(`ghcr.io/pewu/topola-viewer:latest`) using Docker Compose:

```bash
docker compose up
```

To build from local source and start:

```bash
docker compose -f docker-compose.build.yml up
```

To force a rebuild from source and start:

```bash
docker compose -f docker-compose.build.yml up --build
```

#### Custom Port and Static URL

You can customize the host port (`PORT`, default: `8080`) and pre-load a static
tree URL (`STATIC_URL`) using environment variables or a `.env` file:

```bash
PORT=3000 STATIC_URL=https://example.org/sample.ged docker compose up
```

Or when building from source:

```bash
PORT=3000 STATIC_URL=https://example.org/sample.ged docker compose -f docker-compose.build.yml up
```

### Running Topola Viewer with Docker

To pull and run Topola Viewer:

```bash
docker run -d -p 8080:8080 ghcr.io/pewu/topola-viewer:latest
```

Open your web browser and go to `http://localhost:8080` to upload your family
tree files locally.

### Running with Your Own Data (Zero-Build Run)

You can serve a standalone, pre-loaded family tree with zero compilation by
mounting your family tree data (a `.ged` file or a zipped `.gdz` archive
containing photos) directly into the running container:

```bash
docker run -d -p 8080:8080 \
  -e STATIC_URL=my_family.gdz \
  -v ./my_family.gdz:/app/public/my_family.gdz \
  ghcr.io/pewu/topola-viewer:latest
```

### Building the Base Image Locally

To build the base image from source:

```bash
docker build -t topola-viewer -f docker/Dockerfile .
```

### Ready-To-Use Standalone Templates

For creating completely self-contained Docker images that bundle your genealogy
data and serve it instantly, see these pre-configured examples:

1. **[Simple Standalone Tree](docker/examples/simple/)**: Demonstrates how to
   package and pre-load a `.ged` file directly inside a custom image.
2. **[Standalone Tree with Photos](docker/examples/photos/)**: Packages your
   family tree and a `photos/` folder into a valid `.gdz` archive on-the-fly.

## Additional options

### `handleCors`

Add `&handleCors=false` to the URL to avoid using the CORS proxy

### `embedded`

Add `&embedded=true` to the URL. This option removes the options to open a
different file. It is an option that was intended to be used when Topola
Genealogy Viewer is in an iframe.

### `lang`

Override the UI and date formatting language via the `lang` query parameter in
either the hash route (e.g. `#/view?url=...&lang=pl`) or the top-level URL (e.g.
`/?lang=pl#/view?url=...`).

Supported language codes: `bg`, `cs`, `de`, `en`, `es`, `fi`, `fr`, `hu`, `it`,
`nl`, `pl`, `pt`, `ru`, `sv`, `uk`. Full locale tags (such as `de-DE`, `en-GB`,
or `nl_NL`) are also accepted and matched by their primary language subtag. When
`lang` is omitted, the browser's language (`navigator.language`) is used;
unsupported languages fall back to English (`en`).
