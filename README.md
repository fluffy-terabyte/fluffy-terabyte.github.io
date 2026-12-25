# fluffybyte.me

**The links page of fluffy_byte, a VTuber and electronic bunny who streams on Twitch.**

[Visit the site](https://fluffybyte.me) · [Run it locally](#run-it-locally) · [Architecture](ARCHITECTURE.md) · [Contributing](CONTRIBUTING.md)

![The fluffybyte.me page: a lilac and purple card over a pixel town of power lines, dark houses and laboratory tubes, with an animated avatar in a dashed ring, the name fluffy_byte in pixel letters, the next stream, a Twitch button, social links and a small pixel bunny girl](docs/screenshot.jpg)

*The page is in Spanish and English. Code and documents are in English.*

## What visitors can do

- **Watch the stream.** The next stream and the Twitch button come first. The button changes while the channel is live.
- **Check the week.** The schedule opens Monday to Sunday, in the visitor's own time zone or any other from the list. It comes from the Twitch calendar.
- **Play with Fluffysita.** The mascot hops from edge to edge of the card, sits on its buttons and comes when someone presses an empty spot. She likes having her head petted, and gets angry when squished too often.
- **Shake the wires.** The town behind the card changes with the hour of the visit. Presses, the mouse and Fluffysita's landings all reach it.
- **Read it in Spanish or English.** The page opens in Spanish, and the switch to English is remembered.
- **Follow along.** Discord, X, Instagram, YouTube and TikTok are one tap away.
- **Lend a hand.** Ko-fi and Throne have their own buttons, apart from the social links.
- **Keep it still.** Nothing moves for anyone whose device asks for reduced motion.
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

1. **Edit a link or a text.** The Spanish text is in [`index.html`](index.html) and the English text in [`js/language.js`](js/language.js).
2. **Look at it.** Reload the page and check it at desktop and phone widths.
3. **Run the checks.** They catch missing files, images without a description, and titles or addresses that no longer agree.

   ```sh
   python3 -m unittest discover tests
   ```

## Keep the schedule right

Streams come from the Twitch calendar on their own. Two lists at the top of [`js/schedule.js`](js/schedule.js) are edited by hand: `USUAL_DAYS`, the days shown as unconfirmed until Twitch has them, and `DAYS_OFF`, the dates without a stream.

## Publish

GitHub Pages publishes every push to `main`, usually in under a minute.

## Where to look

| Area | Files |
| --- | --- |
| Spanish text, links and search metadata | [`index.html`](index.html) |
| Page for unknown addresses | [`404.html`](404.html) |
| Colors, type and layout | [`css/`](css/) |
| Languages, schedule, background, mascot and email link | [`js/`](js/) |
| Avatar, mascot, schedule icons and share image | [`img/`](img/) |
| Checks on the published files | [`tests/`](tests/) |

[ARCHITECTURE.md](ARCHITECTURE.md) covers the rest, including the files that must not be deleted.

## Project status

The site is live. [TODO](TODO.md) lists the known pending work.

## Contributing

Read the [contribution guide](CONTRIBUTING.md) and the [code style](CODESTYLE.md) before opening a pull request. Commits follow [Conventional Commits](https://www.conventionalcommits.org).

## License

The repository does not currently specify a license.
