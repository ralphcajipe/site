# AGENTS.md

## Principles

- Keep this site zero-build static HTML, CSS, and JS (no bundler, no `node_modules`).
- Enforce recurring rules in `scripts/check.mjs` with actionable diagnostics instead of adding prose here.
- Keep `styles/`, `js/`, `images/`, and `scripts/` boundaries intact.
- Do not add code comments or unsolicited Markdown files; `scripts/check.mjs` enforces both.

## Verify Before Done

```bash
node scripts/check.mjs
node scripts/verify-server.mjs --smoke
```

See `FEATURE_MAP.md` for user-facing flows and browser verification criteria.

## Git Safety

- Never run `git push` automatically. Commit locally with conventional commits and wait for explicit approval to push.
