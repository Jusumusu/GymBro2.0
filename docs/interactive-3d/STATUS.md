# Interactive anatomy and Focus refinement — review status

The active branch is `feature/interactive-3d-muscle-map-focus-refinement`, based on released main `beaa51fd0eb73a2e82e7f7bed968318df4451d87` / 0.9.0. The working application preview is 0.10.0. New aesthetics await the user's selections; nothing is merged into main.

The review groups five areas, each with three interactive alternatives: genuine 3D anatomy, one-screen Focus layouts, Focus motion, the secondary workout menu, and rest completion. Both themes and short-phone, keyboard and large-text states are included. The November 28 refinement applies calm non-flesh colors and clear individual-muscle borders to all three anatomy concepts; see USER_REFINEMENTS.md. The actual app retains its approved Athletic Atlas, Focus design and toolbar until selection. The new model is a separately attributed, locally loaded anatomical GLB, with independently selectable muscle geometry; see MODEL_LICENSE.md and RENDERING.md for the source, license, mapping and rendering limits.

Independent functional changes are implemented:

- Gains no longer duplicates the full Weekly Review. The dedicated review, historical controls, workout teaser, goals and shared calculations remain.
- Charts display locale-aware values with at most one decimal. Raw source records, calculation inputs and exports retain their precision; tiny nonzero values use an explicit inequality.
- Chart tooltips dismiss on outside interaction, another chart, scrolling, navigation and Escape, while native horizontal dragging and vertical page panning remain.
- Rest audio now recovers from interrupted contexts through trusted workout gestures, retries a still-current cue after resume, and preserves the full completion chime across autosave ticks. Opt-out preferences and one authoritative timer remain. A feature-detected transient audio-session hint is scoped to each cue; external-player ducking, physical speakers and iPhone background behavior are not certified.
- Gains uses the same weighted direct, secondary and stabilizing contributions as the anatomy data model. Existing squat metadata includes glutes and adductors; no unsupported hamstring stimulus is invented. RDLs demonstrate direct hamstring work. No historical records or exercise identities are rewritten. Known exercise illustrations restrict highlights to supported named regions, while readouts retain the existing shared-group totals.

The distribution keeps the existing row layout with theme-readable text. No app identity change, database migration, storage reset, paid dependency or external account integration is introduced. Original and licensed model assets have separate documented rights.

## Verification and reproduction

Current evidence is stored under `artifacts/interactive-3d/`; the final build identities, performance observations and test totals are recorded in verification.json. All fixtures use synthetic records and fresh browser profiles.

```sh
npm test
npm run test:backend
node tests/browser-interactive-3d-audio.mjs
node tests/browser-interactive-3d-charts.mjs
node tests/browser-interactive-muscle-distribution.mjs
node tests/browser-interactive-3d-renderer.mjs
node tests/browser-interactive-3d-gallery.mjs
node scripts/build-interactive-review-cache.mjs
npm run build:review
node tests/browser-interactive-3d-functional.mjs
node tests/browser-interactive-3d-upgrade.mjs
node tests/browser-interactive-3d-pwa.mjs
node tests/browser-interactive-3d-offline.mjs
```

Executed checks distinguish actual Chromium pointer/audio/worker behavior from viewport or lifecycle-event simulation. Physical iPhone/WebKit, Android, device music interruption and installed Home Screen behavior remain unverified. CPU submission times do not establish real-device GPU frame rates.

Production remains `gymbro-local`; the application preview remains `gymbro-preview-v1`, with separate writer locks, workers and caches. The gallery does not open either journal and uses a narrowly scoped dependency cache. Actual archived 0.9 preview upgrades retain complete synthetic journals, active workouts and private photo bytes. The composed branch site keeps released production byte-identical. Exact native publication receipts and the draft pull request link are maintained in the pull request after deployment.
