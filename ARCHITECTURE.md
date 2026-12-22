# Architecture

One public page, one error page, and no build step.

## Ownership

| Owner | Boundary |
| --- | --- |
| `index.html` | Visible text, links, metadata and structured data |
| `404.html` | Page shown for unknown addresses |
| `css/home.css` | Look of `index.html`, including brand colors |
| `css/not-found.css` | Look of `404.html` |
| `js/motion.js` | Animation preference and the pause button |
| `js/email.js` | Contact address, built in the browser |
| `fonts/` | Unmodified Latin font files and their licenses |
| `img/` | Avatar, backgrounds, icons and the share image |
| `tests/` | Checks on the files that get published |
| `docs/` | Screenshot shown in the README |
| `_config.yml` | Keeps documents and tests out of the published site |
| `CNAME` | Custom domain used by GitHub Pages |
| `robots.txt`, `sitemap.xml` | What search engines are offered |
| `google2a279f1e2008a857.html` | Proves site ownership to Google Search Console. Keep it |

DNS records live in Namecheap. The certificate and HTTPS settings live in
GitHub Pages. Neither is controlled from this repository.

## Constraints

- **Links work without JavaScript.** Only the email link and the pause button
  need it.
- **`motion.js` loads in the head without `defer`.** It sets the `still` class
  before the first paint. CSS and the avatar react to that class.
- **Each animated image has a `-still` twin.** Pausing swaps the file. Change
  both when the artwork changes.
- **Dark ink goes on lilac.** White does not reach readable contrast there.
