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
| `js/language.js` | Language detection, the switch and English text |
| `js/timezone.js` | Time zone list and the visitor's choice |
| `js/schedule.js` | Twitch calendar, live check, usual days and days off |
| `js/week.js` | Opens and closes the schedule dialog, also from `#horario` |
| `js/wired.js` | The town behind the card and the liquid in the header, drawn on two canvases |
| `js/email.js` | Contact address, built in the browser |
| `img/` | Avatar, schedule art, site icons and the share image |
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
  email link and the schedule dialog need it.
- **`motion.js` loads in the head without `defer`.** It sets the `still` class
  before the first paint. CSS and the avatar react to that class.
- **The avatar has a `-still` twin.** Reduced motion swaps the file. Change both
  when the artwork changes.
- **Scripts share globals in order.** `language.js` defines `site` and
  `timezone.js` defines `timezone`. `schedule.js` reads both, so keep the order
  in `index.html`.
- **Twitch owns the schedule.** Every visit reads the public calendar, with no
  key, and an open page reads it again every ten minutes. `USUAL_DAYS` only shows
  when Twitch has no stream ahead or does not answer. A cancelled week of a repeating stream is not in
  the calendar, so its date goes in `DAYS_OFF`.
- **Live means the channel is on.** The page asks for Twitch's live preview image,
  never the calendar. Twitch keeps that answer for one minute while the channel is
  off and five while it is on, so the notice can be that late.
- **Pixel letters are drawings.** The name, the line under it and the footer are SVG
  paths, one for each language, with the text beside them for screen readers.
- **The mascot is on hold.** Fluffysita's last version is in commit
  `b15ddce`, until her drawings and interactions are better.
- **The town is decoration.** It draws 12 frames a second, stops while the page is
  hidden or the schedule is open, and shows one still picture with reduced
  motion. Its colors live in `css/home.css`, one set each for day, evening and
  night.
- **The town tells fluffy_byte's story.** The broken tube and Conejito, the
  slime, come from her character profile. Keep them when the drawing changes.
- **Dark ink goes on lilac.** White does not reach readable contrast there.
