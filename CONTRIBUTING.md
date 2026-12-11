# Contributing

## Workflow
1. Create an issue (feature or bug template). Link the Figma frame for UI work.
2. Branch from `main`: `feat/<short-name>`, `fix/<short-name>`, `chore/<short-name>`.
3. Commit with [Conventional Commits](https://www.conventionalcommits.org): `feat(booking): allow multi-room bookings`.
4. Open a PR using the template. CI must be green; at least one review.
5. Squash-merge. The PR title becomes the commit message.

## Code standards
See [AGENTS.md](AGENTS.md). In short: respect module boundaries, money as `long` VND, inject `Clock`, new Flyway
migration for every schema change, tests for every behaviour change, ADR for every significant decision.
