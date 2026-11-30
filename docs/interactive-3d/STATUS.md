# Gym Bro 0.10 — release

The user selected **Anatomy B · Focus C · Motion C · Menu A · Timer B** on November 28, 2026. All five are integrated in the actual application on `feature/interactive-3d-muscle-map-focus-refinement` / PR #8. Approval is recorded in approval.json. The user authorized release with “merge to main” on November 30, 2026. The approved preview is `f4dc633` / `712d4f21afad`; release preparation verifies upgrades from production 0.9.0 (`beaa51f`, build `2be4050f23d5`) and that published preview. See RELEASE.md for the final release evidence and publication receipts.

- Anatomy B uses the neutral, clearly bordered licensed 3D model with real saved training data, orbit/pinch/raycast selection, a strong teal selection fill/outline across both sides of familiar muscle groups, named controls, trends and recent exercises. Selection and theme changes retain the model/camera. The approved Atlas remains a WebGL/load-error fallback. The GLB and full required notices enter the verified app cache, including first use offline.
- Focus C uses the Balanced Training Panel for current logging, prior performance, the set queue, timer and navigation. The Focus shell/stage stay mounted through saved set completion and exercise changes. Short screens reserve timer space; large text and keyboard-height views keep controls reachable through contained scrolling.
- Motion C follows a native finger gesture and settles over 360 ms with a restrained opacity handoff. One gesture produces one navigation/write; pointer capture, rapid reversals, pending writes, canceled saves, supersets and Reduced Motion are covered.
- Menu A keeps Focus visible beside an anchored dropdown containing the existing workout tools. Outside interaction, keyboard navigation and dialog focus return work without saving or replacing edited fields.
- Timer B presents a compact floating completion alert and large Dismiss Alert action using the existing single timer/audio system. Dismissal clears only the timer.

The earlier graph precision/dismissal, duplicate Weekly removal, weighted contribution and audio repairs remain included. No schema migration, record reset, exercise-ID rename, app identity change or paid infrastructure was introduced. Source/license and regional-estimate limits are documented in MODEL_LICENSE.md, RENDERING.md, FOCUS-TIMER-IMPLEMENTATION.md, MOTION-IMPLEMENTATION.md and MENU_IMPLEMENTATION.md.

## Preview implementation verification (before release)

`implementation-verification.json` records the final integrated build, exact published-preview upgrade, test totals, source captures and limitations. `verification.json` retains the earlier pre-integration review evidence. The implementation landing page is `implementation/`; the original fifteen comparisons remain at `review/`.

387 unit and 9 backend tests pass. Final actual-app checks cover native swipe, stable completion, both themes, every selected interface, original journal records, independent Weekly Review and offline model loading. The exact previously published 0.10 preview upgrades without interrupting its workout or changing journal/photo bytes; the 2.55MB GLB is available on first offline visit. The composed site verifies byte-identical 0.9 production and all 106 preview offline-asset digests.

All fixtures are synthetic in fresh browser profiles. Chromium checks distinguish native touch/keyboard/IDB/Web Audio/worker behavior from viewport and keyboard-height simulation. Physical iPhone/WebKit/Android, OS keyboard/assistive-technology behavior and external music interruption remain unverified.

The exact publication receipts and working URLs are maintained in PR #8. GitHub Pages now deploys this branch successfully to `/preview/`; the earlier protection rejection was superseded by run 46256032629 attempt 2. No rule was changed or bypassed by this implementation. The existing owner-private review Site retains the preceding selected-design mirror.

The November 29 refinement keeps all 14 training groups but removes individual-head selections and technical names from the actual map. Both sides select together, with a visible teal surface and bold border, including when untrained or using the direct-only filter. The visible camera toolbar and angle presets are removed as requested; touch gestures and keyboard controls remain. See USER_REFINEMENTS.md and `artifacts/interactive-3d/implementation/anatomy/results.json`.

Reproduce the main applied checks with:

```sh
npm test
npm run test:backend
npm run build:review
node tests/browser-interactive-3d-applied.mjs
node tests/browser-interactive-3d-approved-upgrade.mjs
node tests/browser-anatomy-3d-integration.mjs
node tests/browser-interactive-focus-applied.mjs
node tests/browser-interactive-3d-motion.mjs
node tests/browser-workout-menu.mjs
```

## Gains navigation refinement

The top tracking navigation uses the existing touch-responsive liquid glass with a softer floating selection pill and cleaner spacing, following the user's rejection of the initial boxed treatment. All seven destinations fit without scrolling in two aligned mobile rows or one wider-screen row. Preview build 712d4f21afad preserves the grouped Anatomy B map and approved workout interfaces. See GAINS_NAVIGATION.md and `artifacts/interactive-3d/gains-navigation-glass/results.json` for 12 browser check groups, 56 layout/theme cases, native touch/keyboard, independent selection state, accessibility and offline verification. The preceding solid-navigation captures and baseline anatomy/update evidence remain historical records for their tested builds.

## Main release verification

The user authorized release on November 30, 2026. Release notes identify the approved 0.10.0 update. The exact production 0.9.0 and published preview 0.10.0 both upgrade independently through explicit consent, with complete journal/photo retention, first-use offline 3D anatomy and working selected interfaces. Eleven actual release browser checks pass alongside 387 unit and 9 backend checks. See RELEASE.md and `artifacts/interactive-3d/production-release/results.json`; merge/deployment receipts are maintained in PR #8.
