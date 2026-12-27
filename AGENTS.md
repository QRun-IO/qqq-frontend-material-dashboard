# qqq-frontend-material-dashboard

Level: Installed by others

## Before editing

Read [README.md](README.md), [CONTRIBUTING.md](CONTRIBUTING.md), [CODE_STYLE.md](CODE_STYLE.md) for setup and conventions on this branch.
Apply the existing project instructions in [CLAUDE-NOTES.md](CLAUDE-NOTES.md).
Edit the notes when project rules change. Keep `CLAUDE.md` as the single `@AGENTS.md` import.
For vulnerability reports, follow [SECURITY.md](SECURITY.md).

## Where to work

Key files and directories include `src/`, `public/`, `scripts/`.
Verify dashboard changes against representative data and the intended browser sizes.

## Checks

For `package.json`, run `npm run test`, then `npm run build`.
Update `CHANGELOG.md` for user-visible changes.
Run `git diff --check` and report failed or skipped checks, including any missing prerequisites.

## Differences

This branch has no root Maven wrapper. Check its Maven and JDK requirements before building.
