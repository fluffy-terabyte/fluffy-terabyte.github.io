# fluffybyte.me

**The links page of fluffy_byte, a Colombian VTuber and electronic bunny who streams on Twitch.**

[Visit the site](https://fluffybyte.me) · [Run it locally](#run-it-locally) · [Architecture](ARCHITECTURE.md) · [Contributing](CONTRIBUTING.md)

![The fluffybyte.me page: an avatar with black hair and purple eyes over a lilac pixel skyline, the name fluffy_byte in pixel letters, a large Twitch button and a row of social links](docs/screenshot.jpg)

*The page is in Spanish, like the streams. Code and documents are in English.*

## What visitors can do

- **Watch the stream.** The Twitch button comes first, next to the weekly schedule.
- **Follow along.** Instagram, TikTok, YouTube, X and Discord are one tap away.
- **Lend a hand.** Ko-fi and Throne have their own section, apart from the social links.
- **Stop the motion.** A button pauses every animation, and the page remembers the choice. It starts paused for anyone whose device asks for reduced motion.
- **Write an email.** The address is put together in the browser, so spam bots do not find it in the HTML.

## Run it locally

You need Python 3 and nothing else. There are no packages to install and no build step.

```sh
git clone https://github.com/fluffy-terabyte/fluffybyte.me.git
cd fluffybyte.me
python3 -m http.server 8000
```

Open <http://localhost:8000>.

## Make your first change

1. **Edit a link or a text.** Everything visitors read is in [`index.html`](index.html).
2. **Look at it.** Reload the page and check it at desktop and phone widths.
3. **Run the checks.** They catch missing files, images without a description, and titles or addresses that no longer agree.

   ```sh
   python3 -m unittest discover tests
   ```

GitHub Pages publishes every push to `main`, usually in under a minute.

## Where to look

| Area | Files |
| --- | --- |
| Text, links and search metadata | [`index.html`](index.html) |
| Page for unknown addresses | [`404.html`](404.html) |
| Colors, type and layout | [`css/`](css/) |
| Pause button and email link | [`js/`](js/) |
| Avatar, backgrounds and share image | [`img/`](img/) |
| Checks on the published files | [`tests/`](tests/) |

[ARCHITECTURE.md](ARCHITECTURE.md) covers the rest, including the files that must not be deleted.

## Project status

The site is live. [TODO](TODO.md) lists the known pending work.

## Contributing

Read the [contribution guide](CONTRIBUTING.md) and the [code style](CODESTYLE.md) before opening a pull request. Commits follow [Conventional Commits](https://www.conventionalcommits.org).

## License

The repository does not currently specify a license. The fonts in [`fonts/`](fonts/) keep their own: Inter and Jersey 10 use the SIL Open Font License.
