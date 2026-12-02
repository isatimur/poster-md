# Changelog

All notable changes to this project are listed here.

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and the project uses [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [0.1.0] - 2026-12-02

First release.

### Added

- Agent skill `poster-md` for Claude Code, Cursor, Codex and other agents. The skill asks for missing details, writes an event JSON file, validates it, shows three themes side by side and renders every format.
- Zero-dependency Node CLI (Node 20 or newer) with the commands `validate`, `render`, `pack`, `preview`, `png`, `pdf`, `themes` and `formats`.
- One event renders to A3, A2 and US Tabloid posters and to 1080×1080, 1080×1350 and 1080×1920 social posts. `pack` writes all six as HTML, plus PNG when Playwright is installed.
- The headline grows to the largest size that fits its box, found by binary search.
- An optional QR code for the event link. The encoder comes from menu-md and is checked by decoding.
- Five themes: `swiss`, `xerox`, `bauhaus`, `riso` and `cinema`.
- Dates in the poster's language, time zones with their offset, and right-to-left pages for Arabic, Hebrew, Persian and Urdu. All user text is escaped.
- Seven invented example events, one in Japanese and one in Arabic.
- Website on GitHub Pages, built from real engine output.

[Unreleased]: https://github.com/isatimur/poster-md/compare/v0.1.0...HEAD
[0.1.0]: https://github.com/isatimur/poster-md/releases/tag/v0.1.0
