# Architecture

One public page, one error page, and no build step.

## Ownership

| Owner | Boundary |
| --- | --- |
| `index.html` | Links, metadata, structured data and the Spanish text |
| `404.html` | Page shown for unknown addresses |
| `css/home.css` | Look of `index.html`, including brand colors |
| `css/not-found.css` | Look of `404.html` |
| `js/motion.js` | Follows the device's reduced motion setting |
| `js/language.js` | Language detection, the switch, English text and everything the mascot says |
| `js/timezone.js` | Time zone list and the visitor's choice |
| `js/schedule.js` | Twitch calendar, live check, usual days and days off |
| `js/week.js` | Opens and closes the schedule dialog, also from `#horario` |
| `js/wired.js` | The town behind the card and the liquid in the header, drawn on two canvases |
| `js/mascot.js` | Movement, moods and touch of Fluffysita, the mascot |
| `js/email.js` | Contact address, built in the browser |
| `img/` | Avatar, mascot sprite sheet, schedule art, site icons and the share image |
| `tests/` | Checks on the files that get published |
| `docs/` | Screenshot shown in the README |
| `_config.yml` | Keeps documents and tests out of the published site |
| `CNAME` | Custom domain used by GitHub Pages |
| `robots.txt`, `sitemap.xml` | What search engines are offered |
| `google2a279f1e2008a857.html` | Proves site ownership to Google Search Console. Keep it |

DNS records live in Namecheap. The certificate and HTTPS settings live in
GitHub Pages. Neither is controlled from this repository.

## Constraints

- **Links work without JavaScript.** The usual hours show as plain text. The
  email link, the schedule dialog and the mascot need it.
- **`motion.js` loads in the head without `defer`.** It sets the `still` class
  before the first paint. CSS and the avatar react to that class.
- **The avatar has a `-still` twin.** Reduced motion swaps the file. Change both
  when the artwork changes.
- **Scripts share globals in order.** `language.js` defines `site`,
  `timezone.js` defines `timezone`, `schedule.js` defines `schedule` and
  `wired.js` defines `wired`. Later scripts read them, so keep the order in `index.html`.
- **Twitch owns the schedule.** The page reads the public calendar and the live
  preview image, with no key. A cancelled week of a repeating stream is not in
  the calendar, so its date goes in `DAYS_OFF`.
- **The mascot never blocks a link.** Off the header, presses go through her, and
  she flies away from a link the visitor reaches for.
- **The town is decoration.** It draws 12 frames a second, stops while the page is
  hidden or the schedule is open, and shows one still picture with reduced
  motion. Its colors live in `css/home.css`, one set each for day, evening and
  night.
- **The town tells fluffy_byte's story.** The tubes, the floating bunny and
  Conejito, the slime, come from her character profile. Keep them when the
  drawing changes.
- **Dark ink goes on lilac.** White does not reach readable contrast there.
