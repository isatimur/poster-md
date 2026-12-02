# poster-md

[![CI](https://github.com/isatimur/poster-md/actions/workflows/ci.yml/badge.svg)](https://github.com/isatimur/poster-md/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![Release](https://img.shields.io/github/v/release/isatimur/poster-md)](https://github.com/isatimur/poster-md/releases)
[![Website](https://img.shields.io/badge/site-isatimur.github.io-141414)](https://isatimur.github.io/poster-md/)

Describe your event, get a poster for the wall and the matching posts for social media.

![A risograph poster for an invented hackathon, made by poster-md: pink and blue inks overprinted, the pink plate off register](site/shots/night-shift-hackathon-a3.jpg)

poster-md is an agent skill for Claude Code, Cursor, Codex and other coding agents, with a zero-dependency Node CLI. Website: https://isatimur.github.io/poster-md/

## What it does

- Turns what you say about an event into a small JSON file: title, date, time zone, venue, lineup, price, link.
- Renders it to print posters (A3, A2, US Tabloid) and social posts (1080×1080, 1080×1350, 1080×1920), as HTML, and as PNG when Playwright is installed.
- Fits the headline to its box by binary search, and turns the link into a QR code.
- Ships five themes: Swiss, punk xerox, Bauhaus, risograph and cinema one-sheet.
- Escapes all user text, prints dates in the poster's language, and sets right-to-left pages for Arabic, Hebrew, Persian and Urdu.
- Runs on Node 20 or newer with no dependencies.

## Install

Claude Code:

```text
/plugin marketplace add isatimur/poster-md
/plugin install poster-md@poster-md
```

Cursor, Codex and other agents ([skills.sh](https://skills.sh)):

```bash
npx skills add isatimur/poster-md
```

Command line (Node 20 or newer):

```bash
npx github:isatimur/poster-md pack event.json --theme riso
```

## Ask your agent

> Poster for our hackathon, 8 to 10 October at the old tram depot in Leipzig. Free, register at nightshift.example.

The skill will:

1. Ask for the details it does not have yet.
2. Write a small JSON file next to your notes and validate it.
3. Show your event in three themes, so you can pick one.
4. Render every format and open the contact sheet.

The skill never invents dates, prices or names.

## Themes

| | | |
| --- | --- | --- |
| ![Swiss theme: a heavy grotesque headline and rotated bars](site/shots/blue-hour-jazz-a3.jpg) **swiss** | ![Xerox theme: a ransom-note headline, halftone and tape](site/shots/static-tea-gig-a3.jpg) **xerox** | ![Bauhaus theme: circles and bars in red, yellow and blue](site/shots/quinta-verde-market-a3.jpg) **bauhaus** |
| ![Riso theme: a Japanese record fair in pink and blue ink](site/shots/hoshizora-record-fair-a3.jpg) **riso** | ![Cinema theme: a striped sun over hills and a billing block](site/shots/tide-line-screening-a3.jpg) **cinema** | ![Swiss theme in Arabic, right to left](site/shots/shaded-streets-talk-a3.jpg) **swiss**, Arabic |

More in [skills/poster-md/references/themes.md](skills/poster-md/references/themes.md).

## Use the CLI

From a clone, run `node cli/poster-md.mjs <command>`.

```text
poster-md validate <event.json>
poster-md render   <event.json> [--theme <id>] [--format a3|a2|tabloid|square|portrait|story] [--out poster.html]
poster-md pack     <event.json> [--theme <id>] [--out <folder>] [--no-png]
poster-md preview  <event.json> [--themes a,b,c] [--format <id>] [--out previews.html]
poster-md png      <poster.html> [--out poster.png]   # needs Playwright
poster-md pdf      <poster.html> [--out poster.pdf]   # needs Playwright
poster-md themes | formats
```

The input format is in [skills/poster-md/references/schema.md](skills/poster-md/references/schema.md) and [schema/poster-md.schema.json](schema/poster-md.schema.json). The events in [examples/](examples/) are invented.

## Develop

```bash
npm install          # one dev dependency: jsQR, to decode the QR codes in the tests
npm test             # engine, fit, QR, XSS, CLI and repo tests
npm run check        # manifests, versions, layout, site links, npm pack contents
npm run print-check  # every example x theme x format fits; print formats print on one page (needs Playwright)
npm run site         # rebuild site/examples, site/shots and the sitemap (needs Playwright)
npm run og           # rebuild og.png, the favicons and the plugin icon (needs Playwright)
npm run shots        # screenshot the site at 1440, 768 and 390 px (needs Playwright)
```

Set `PLAYWRIGHT_PATH` if Playwright is installed where Node cannot find it. See [CONTRIBUTING.md](CONTRIBUTING.md).

The QR encoder comes from [menu-md](https://github.com/isatimur/menu-md), with its decode test.

## More agent skills

[presentation-md](https://github.com/isatimur/presentation-md) (slide decks), [menu-md](https://github.com/isatimur/menu-md) (menus), [invoice-md](https://github.com/isatimur/invoice-md) (invoices) and [certificate-md](https://github.com/isatimur/certificate-md) (certificates).

## License

MIT. See [LICENSE](LICENSE). Report security problems in private, as [SECURITY.md](SECURITY.md) explains.
