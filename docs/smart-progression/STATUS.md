# Approved smart progression UI — implemented and verified

The user selected **Focus B · Progression Tree A · Button Interactions A · For Today B**. These designs are integrated in the actual app on `feature/smart-progression-mobile-refinement` / [PR #9](https://github.com/Jusumusu/GymBro2.0/pull/9). The user authorized the main release on December 30, 2026. See RELEASE.md and PR #9 for the production verification and final deployment receipt.

Release production: **0.11.0 / `f9b98743b5bc`**. Separate preview: **0.11.0 / `c5e7fdb9802b`**. The verified preceding production was 0.10.0 / `f9a1b49abb18` from main `5bb99b1f76896256b080a302c0be532feb2d76b9`.

## Result

- **Focus B:** real current-set card, last performance, vertical set list and bottom exercise chooser. Exact loads, optional RIR, warm-up/drop/failure/superset behavior, menu tools and shared rest/audio remain. Fields stay reachable with small/keyboard-height viewports and large text.
- **Tree A:** open from supported library movements or a saved program’s Progression map. Global/per-exercise opt-out, real separate histories, reviewed evidence, preferred pathways and dismissals remain optional. A future plan changes only after an exact-row review, new target prescription and explicit confirmation. Current drafts/history stay exact.
- **Buttons A:** restrained press scale, visible keyboard focus, actual busy states, reduced-motion fallback and repeated-submit guards.
- **Today B:** actual local schedule/block/habit recommendation, reason, alternate plans, temporary override, explicit pin/clear and decline. Starts are deliberate and atomically preserve an unambiguous schedule link and existing block targets. Completed/rest/new-journal states stay honest; active drafts retain the existing direct workout view.
- Retained audio repairs, approved Aperture icon assets, additive backup-safe preferences and stable calendar identity correction are documented in AUDIO.md, ICONS.md, DATA_SAFETY.md and AUDIT.md. Persistent foreground blur did not reproduce; approved header appearance was retained.

[Actual selected-screen PDF](selected-ui.pdf), [implementation details](IMPLEMENTED.md), [Focus preservation](FOCUS_APPLIED.md), [daily integration](DAILY_UI.md) and [original review](DESIGN_NOTES.md) record behavior and limits.

## Executed checks

| Check | Actual result |
| --- | --- |
| Full project unit suite | **522 passed**, zero failed |
| Backend suite | **9 passed**, zero failed |
| Actual integrated app | **11 groups passed**: schedules/blocks, daily controls, paired-theme mobile card/tree layouts, native press/reduced-motion, rapid starts, Focus logging, exact plan replacement, focus return, library entry, backups and completed/rest/new-journal states; zero runtime errors and no concurrent runtime input changes |
| Actual Focus B | **7 groups passed**, 48 paired-theme layouts across 320–1440px and 568/740/844px; real logging/timer/navigation, large text at 360px visual height, distinct set types/supersets and native expiry; zero errors |
| Native audio with integrated Focus | **6 groups passed**: real PCM, trusted normal/Focus activation, all countdowns/completion, autosave continuity, suspension recovery and opt-out |
| Exact archived 0.10 → selected 0.11 update | **9 groups passed**: explicit update, exact old records/draft/preferences/photo bytes, first offline anatomy/icons, photo-inclusive backups and unchanged offline production; candidate `c5e7fdb9802b`, concurrent runtime changes `[]` |
| Old installed worker / direct gallery entry | **5 groups passed**, with no app update or journal changes |
| Checked review runtime and composed build | Pure dependency/digest check passed; every stable production file verified byte-identical |

New retained evidence lives under `artifacts/smart-progression/applied/`, `focus-applied/`, `audio-applied/` and `upgrade/`. Additional scoped daily UI evidence covers 42 card and 28 dialog states. Earlier pre-selection gallery/audit receipts remain historical evidence, not a claim that the selected UI was integrated at that time.

The integration checks found and fixed dialog focus return after plan redraw, legacy Focus input scroll margins and a traveling highlight briefly covering set labels. A test selector was corrected to choose visible library results rather than hidden recent rows. The upgrade test now validates the actual candidate release notes rather than the superseded development-review copy.

## Preview and boundaries

Production release verification is recorded in [RELEASE.md](RELEASE.md). Actual selected UI captures remain available in [selected-ui.pdf](selected-ui.pdf). The earlier private Site reports native deployment success, but the user’s Chrome shows ERR_FAILED at its root. The Cloud environment’s published policy rejected access to that hostname; live reachability remains unresolved. Do not treat a publication receipt alone as proof this user can open that Site. No audience or protection-rule changes were made.

All journals/captures are synthetic. Chromium exercised actual IndexedDB, workers, Web Audio, WebGL, native touch/mouse and media emulation. Physical iOS/Android, WebKit, mobile keyboards, OS shortcut refresh and external music/Bluetooth remain unverified. Different variation records, custom IDs, historical data, preferences, backup formats and production/preview scopes are preserved. The approved 0.11 release is authorized; merge/deployment receipts are maintained in PR #9.
