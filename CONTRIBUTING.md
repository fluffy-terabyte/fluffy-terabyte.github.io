# Contributing

These rules apply to people and coding agents.

## Workflow

1. Pick one change a visitor or the owner would notice.
2. For a bug, reproduce it first.
3. Make the change in the file responsible for it. See
   [ARCHITECTURE.md](ARCHITECTURE.md).
4. Update the documents when behavior or structure changes. Put deferred work
   in [TODO.md](TODO.md).
5. Run `python3 -m unittest discover tests`.

## Before publishing

Review the final version with the available frontend and SEO skills, fix what
matters, and measure again. Then confirm:

- Every control does what it says, and every link opens the right profile.
- Text contrast is at least 4.5:1 and touch targets are at least 44 px.
- The page works with a keyboard, at 375 px wide and with reduced motion.
- Title, description, share image and structured data still agree.

## Commits

Use [Conventional Commits](https://www.conventionalcommits.org) in English and
in the imperative: `feat(links): add Bluesky`, `fix(email): restore the link`,
`docs: explain the motion preference`.

Keep each commit to one change. Do not add generated-by or co-author trailers
for tools. Do not rewrite shared history unless the owner asks.
