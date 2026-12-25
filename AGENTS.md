# Agent guidance

Read [CONTRIBUTING.md](CONTRIBUTING.md) for the workflow and commits,
[CODESTYLE.md](CODESTYLE.md) for code rules, and
[ARCHITECTURE.md](ARCHITECTURE.md) before moving files or responsibilities.

- Code, comments, file names, documents and commits are in English. Text that
  visitors read is in Spanish and English. Change both.
- `CNAME` connects the site to its domain. Never delete or edit it as part of
  another change.
- A push to `main` publishes the site. Do not push or rewrite history unless
  the owner asks.
- Run `python3 -m unittest discover tests` and look at the page at desktop and
  phone widths before calling a change done.
- Keep [ARCHITECTURE.md](ARCHITECTURE.md) in step with the files. Say which
  checks ran and what was left unverified.
- Never commit passwords, tokens or personal contact details beyond the public
  address already on the page.
