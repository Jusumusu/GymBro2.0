# Gym Bro 0.11.0 release

The user authorized a normal merge to main on December 30, 2026 for PR #9, after selecting Focus B, Progression Tree A, Button Interactions A and For Today B. This supersedes the earlier review-only merge boundary for this release.

The approved feature source is `1ade70cbbf12a801bb1ece3871373e4b00836938`. Release preparation adds authorization, this report, and executable production-upgrade evidence; it changes no application behavior. The merge commit and GitHub Pages deployment receipt are recorded in [PR #9](https://github.com/Jusumusu/GymBro2.0/pull/9).

## Release builds

- Production: **0.11.0 / `f9b98743b5bc`**.
- Separate preview: **0.11.0 / `c5e7fdb9802b`**.
- Preceding released production: 0.10.0 / `f9a1b49abb18`.
- Preceding released preview: 0.10.0 / `1356c7c95c7a`.

Production remains `gymbro-local`; preview remains `gymbro-preview-v1`, with separate writer locks, worker scopes and caches. Updates remain explicit and verified; publishing never reloads an active workout automatically or resets storage.

## Executed release verification

- `npm test`: **522 passed**, zero failed.
- `npm run test:backend`: **9 passed**, zero failed.
- `npm run build:site`: production and preview composed successfully, with complete verified offline shells.
- `node tests/browser-smart-progression-release.mjs`: **11 groups passed**, zero runtime errors, using exact archived main `5bb99b1` for both released scopes, actual browser worker updates, IndexedDB and photo bytes. Publishing leaves the current workout open; explicit production installation preserves every pre-existing record, then Focus B, normal workout, first-use anatomy, Gains navigation and private media reopen offline. The old preview remains intact through production activation and updates independently afterward. Added smart preferences remain inert defaults.
- Prior selected-UI verification remains in STATUS.md: 11 integrated app groups, 7 Focus groups/48 layouts, 6 native audio groups and 9 Pages-shaped preview-upgrade groups. Release production and preview use the same approved runtime source with scope-specific metadata.

Retained release evidence: `artifacts/smart-progression/production-release/`, including actual updater/workout screenshots and results.json. All fixtures are synthetic. Chromium was exercised; physical iOS/Android, WebKit, OS shortcut refresh, external music/Bluetooth and device audio remain unverified.

The earlier private review Site had an unresolved ERR_FAILED access issue. The production release uses the repository’s existing main GitHub Pages workflow and its official deployment URL; private Site publication receipts are not used to establish production delivery.
