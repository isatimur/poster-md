# Event JSON

One event is one JSON object. The JSON Schema is in [../schema.json](../schema.json).

| Field | Required | Type | Limit | What it holds |
| --- | --- | --- | --- | --- |
| `title` | yes | text | 90 characters | The headline. `\n` forces a line break. |
| `start` | yes | `YYYY-MM-DD` or `YYYY-MM-DDTHH:mm` | | The clock at the venue when it starts. |
| `end` | no | `HH:mm`, or a full date or date-time | | `HH:mm` is the same day. A night past midnight or a weekend needs the full date. |
| `timezone` | no | IANA zone | | Such as `Europe/Lisbon`, `Asia/Tokyo`, `America/New_York`. The poster shows `GMT+1`. |
| `subtitle` | no | text | 140 characters | One or two sentences under the title. |
| `kicker` | no | text | 40 characters | A short label: a series, "All ages", "Reel 12". |
| `venue` | no | text | 80 characters | The place. |
| `address` | no | text | 140 characters | The street and city. |
| `lineup` | no | list | 12 entries | Names, or `{ "name", "role" }`. 60 characters each. |
| `price` | no | text | 60 characters | As people read it: "€12 at the door", "Free entry". |
| `url` | no | `https://…` | 200 characters | Tickets or details. Printed, and encoded as a QR code. |
| `qr` | no | `true` or `false` | | Default `true` when there is a `url`. |
| `organiser` | no | text | 80 characters | Who runs it. |
| `colour` | no | `#rrggbb` | | A hint for the accent colour. Text on it stays readable. |
| `theme` | no | `swiss`, `xerox`, `bauhaus`, `riso`, `cinema` | | Default `swiss`. See [themes.md](themes.md). |
| `format` | no | `a3`, `a2`, `tabloid`, `square`, `portrait`, `story` | | Default `a3`. `pack` renders all six. |
| `lang` | no | language tag | | Default `en`. Sets the date words. `ar`, `he`, `fa` and `ur` read right to left. |
| `$schema` | no | URL | | Lets editors check the file. |

Any other field is an error.

## Formats

| Format | Size | Use |
| --- | --- | --- |
| `a3` | 297 × 420 mm | Posters for a wall or a window. |
| `a2` | 420 × 594 mm | Big posters. |
| `tabloid` | 11 × 17 in | The US poster size. |
| `square` | 1080 × 1080 px | Feed posts. |
| `portrait` | 1080 × 1350 px | Feed posts, taller. |
| `story` | 1080 × 1920 px | Stories and reels. Keeps clear space at the top and bottom for the app's buttons. |

## Text

- All text is escaped. HTML in any field shows as text; it never runs.
- The headline grows to the largest size that fits its box. A title over 48 characters gets a warning: it prints smaller.
- When the details do not fit, they shrink a little. Over a long lineup, cut it.

## Example

```json
{
  "title": "Tide Line",
  "subtitle": "A fisherman's daughter takes the family boat out alone.",
  "kicker": "Outdoor cinema · Reel 12",
  "start": "2027-08-21T21:15",
  "end": "23:30",
  "timezone": "Europe/Lisbon",
  "venue": "Cine-Terraço do Molhe",
  "address": "Avenida do Farol 3, Porto",
  "lineup": [{ "name": "Marta Sousa Lobo", "role": "directed by" }],
  "price": "€5 · bring a blanket",
  "url": "https://molhe.example/tide-line",
  "organiser": "Cineclube do Molhe",
  "theme": "cinema",
  "lang": "en"
}
```
