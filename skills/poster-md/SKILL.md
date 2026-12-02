---
name: poster-md
description: Describe an event and get a poster for the wall plus the matching social media posts. One event JSON renders to A3, A2 and US Tabloid posters and to 1080x1080, 1080x1350 and 1080x1920 posts, as HTML files (and PNG when Playwright is installed), in five themes, with an optional QR code. Use when the user wants a poster, flyer, gig poster, event announcement, Instagram post or story for a concert, talk, screening, market, meetup, party or hackathon.
license: MIT
metadata:
  author: isatimur
  version: "0.1.0"
  homepage: https://isatimur.github.io/poster-md/
  repository: https://github.com/isatimur/poster-md
---

# poster-md

Turn what the user says about an event into one small JSON file, then into a poster for print and the matching posts for social media. Every output is an HTML file. The user opens it to print it, or shares the PNG.

## Run the engine

The engine is one zero-dependency Node script in this skill's folder. It needs Node 20 or newer.

```bash
node "${CLAUDE_SKILL_DIR}/scripts/poster-md.mjs" help
```

If `${CLAUDE_SKILL_DIR}` is empty in your agent, use the folder that holds this SKILL.md: `node "<skill-folder>/scripts/poster-md.mjs" help`. Keep the quotes; the command works in bash and zsh. In a clone of the repository, `node cli/poster-md.mjs` runs the same engine.

Below, `ENGINE` stands for the full path to `scripts/poster-md.mjs`.

## Rules

- **Never invent facts.** Use only the dates, times, places, prices, names and links the user gives. Ask for what is missing.
- **Keep the user's words.** Fix spelling and tidy the lineup. Do not add slogans, quotes, ratings or "sold out" claims.
- **Keep the user's files.** Do not overwrite or delete their notes or JSON.
- Write the poster in the user's language and set `lang`. Arabic, Hebrew, Persian and Urdu read right to left; dates come out in the right language.

## Workflow

### 1. Collect the details

Ask in one message for what you do not have yet:

- the title, and one line under it (`subtitle`)
- the date and start time, the end time if there is one, and the city or time zone
- the venue and address
- who is on (`lineup`): bands, speakers, film credits, stalls
- the price, and the link for tickets or details (it becomes a QR code)
- who organises it, and a colour if they have one

If the user says "no questions", take the defaults: theme `swiss`, no colour hint, a QR code when there is a link. Say which defaults you took.

### 2. Write the JSON

Write `event.json` next to the user's notes. Every field is in [references/schema.md](references/schema.md).

```json
{
  "title": "Blue Hour Sessions",
  "subtitle": "Late jazz from the Ines Varela Quartet, two sets and an open jam.",
  "start": "2027-03-13T21:30",
  "end": "2027-03-14T01:30",
  "timezone": "Europe/Lisbon",
  "venue": "The Low Lantern",
  "address": "Rua das Gaivotas 18, Lisbon",
  "lineup": [{ "name": "Ines Varela", "role": "tenor saxophone" }],
  "price": "€12 at the door",
  "url": "https://lowlantern.example/blue-hour",
  "organiser": "Low Lantern Jazz Club",
  "colour": "#1f4fd8",
  "lang": "en"
}
```

`start` and `end` are the clock at the venue. `timezone` is an IANA name such as `Europe/Lisbon` or `Asia/Tokyo`; the poster shows the offset (`GMT+1`). A night past midnight needs a full `end` date.

### 3. Validate

```bash
node "ENGINE" validate event.json
```

Fix every error and run it again. Read the warnings too.

### 4. Show the themes

Skip this step when the user named a theme. Otherwise render three themes side by side and ask the user to pick one. All five are in [references/themes.md](references/themes.md); suggest the one that fits the event.

```bash
node "ENGINE" preview event.json --out event-previews.html
node "ENGINE" preview event.json --themes xerox,riso,cinema --out event-previews.html
```

Open the file: `open` on macOS, `xdg-open` on Linux, `start` on Windows.

### 5. Render every format

```bash
node "ENGINE" pack event.json --theme riso --out event-poster
```

This writes `a3.html`, `a2.html`, `tabloid.html` (print), `square.html`, `portrait.html`, `story.html` (social) and `all-formats.html` (a contact sheet) into the folder. When Playwright is installed it also writes a PNG for each. Open `all-formats.html` to check them all at once.

For one format only:

```bash
node "ENGINE" render event.json --theme riso --format story --out story.html
```

To print: margins "None", "Background graphics" on, scale 100%. `node "ENGINE" pdf a3.html` writes a PDF and `node "ENGINE" png story.html` writes a PNG, when Playwright is installed. If it is not, the command says so; tell the user to print from the browser or take a screenshot.

## Report back

Tell the user the folder, the theme, which files to print and which to post, and any warnings. Keep it short.

## Troubleshooting

- **The headline is small.** The title is long. Move detail into `subtitle`, or put a line break (`\n`) where the title should break.
- **The details are small.** The lineup or subtitle is long. Cut it, or use the A2 format.
- **Fonts look plain offline.** Themes load Google Fonts. Without a network they fall back to local fonts. `--no-webfonts` skips the font link on purpose.
- **An extra blank page prints.** Set margins to "None" and scale to 100%.
- **The QR code is missing.** There is no `url`, or `qr` is `false`.
