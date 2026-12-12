# Smart progression design review

Prepared December 11, 2026 on `feature/smart-progression-mobile-refinement`. The user selected Focus B, Progression Tree A, Button Interactions A and For Today B on December 11, 2026. The unselected studies remain here as review history. All review journals are fictional and held in memory. The approved 0.10 Aero identity, fonts, color tokens and lightly frosted material remain the starting point.

## Recommended combination

**Focus A · Map B · Buttons A · Today B**. This keeps the logging surface quiet, uses a compact journey instead of a complex map, gives actions subtle immediate feedback and keeps the recommendation with its reason and override. This was the initial recommendation. The user instead chose **Focus B · Tree A · Buttons A · Today B**, which now controls implementation.

| Area | A | B | C |
| --- | --- | --- | --- |
| Focus | **Pure Focus — recommended.** Large current-set fields and one clear completion action; all-set review moves into a sheet. | Performance Minimal. Last result and every set stay visible; more persistent information. | Progressive Disclosure. Notes and set context expand in place; secondary information needs another tap. |
| Progression map | Exercise Tree. Simpler branches visible together; taller for larger families. | **Exercise Journey — recommended.** Compact horizontal setups beside a clear explanation; branches need a tap. | Progression Network. Explore connections rather than a fixed ladder; more visual attention. |
| Buttons | **Minimal Premium — recommended.** Quiet, quick scale and color feedback, least distracting in Focus. | Soft Physical Response. A shallow depth change makes touch feedback more apparent. | Refined Liquid Interaction. Bounded touch-following reflection; busier than the quiet styles. |
| Daily suggestion | Inline Lead. Open, compact presentation; reason lives behind a disclosure. | **Quiet Workout Card — recommended.** Workout, reason and override together in a modest surface. | Calendar First. Week strip and timeline give scheduling context; uses more space. |

## Focus information hierarchy

The released Focus combines exercise navigation, current exercise/targets, previous performance, set review, weight/reps/RIR editing, completion, rest and secondary tools. The issue is competing persistent information rather than missing functionality. Each proposal prioritizes exercise, current set, editable load/repetitions and completion. RIR remains optional. Last performance, notes, other sets, exercise choice and timer stay accessible. All-set prescriptions, warm-ups, drop sets, supersets and advanced workout tools remain in the real app; the fictional demo shows three working sets and does not claim to implement every workout case.

A prioritizes the current set. B retains the most comparison information. C reveals context in place. Small-height and large-text states permit vertical scrolling when needed to keep every field and action reachable. The keyboard control simulates reduced usable height; it is not a real iPhone keyboard test.

## Try the actual states

- Focus: edit weight, reps and optional RIR; switch exercises; inspect sets/notes; complete a set; pause/resume rest; compare active, complete, rest, keyboard-height and large-text fixtures.
- Map: browse existing push-up IDs and separate fictional histories. Suggestions default off. Review comfort, control, range, comparable setup, equipment and a new target prescription before preparing and explicitly confirming a replacement. Turning suggestions off cancels pending confirmation.
- Buttons: press and hold, save, rapidly repeat, inspect disabled/loading/error states, retry and use keyboard dialogs. These are simulated saves; there is no journal write.
- For today: use the scenario chooser for A–H and a preferred rest day. Inspect why, choose another plan, pin/clear a day, start/resume and finish a fictional workout. Suggestions use the actual pure recommendation engine.

Both themes and 568/740/844px phone heights are selectable. Shortlists last only in this open review session. Send the resulting choices in the conversation; shortlisting alone does not approve integration.

## Actual comparison captures

| Area | Light | Dark |
| --- | --- | --- |
| Focus | [Three options](review/previews/focus-light-overview.png) | [Three options](review/previews/focus-dark-overview.png) |
| Progression | [Three options](review/previews/progression-light-overview.png) | [Three options](review/previews/progression-dark-overview.png) |
| Buttons | [Three options](review/previews/buttons-light-overview.png) | [Three options](review/previews/buttons-dark-overview.png) |
| For today | [Three options](review/previews/daily-light-overview.png) | [Three options](review/previews/daily-dark-overview.png) |

## Direct gallery link

The private Site provides `/smart-progression-review.html`, a real HTML asset with an explicit base for the gallery resources and an explicit self-link. This avoids depending on a host resolving a nested folder URL. The original Pages-compatible gallery remains in place; no app entry, service worker, cache or journal is changed. Actual hosting directory behavior was not reproduced in this environment.

## Rendering, isolation and evidence

`tests/browser-smart-design-review.mjs` exercises the built review with native Chromium touch/mouse/keyboard and media emulation. Captures show actual rendered states, not generated illustrations. Retained evidence and exact check groups are in `artifacts/smart-progression/design-review/results.json`; paired-theme images are beside it. The separate application consistency sweep is in AUDIT.md.

An actual old 0.10 preview service worker initially caused a mixed-module import failure in the new gallery. `scripts/build-smart-review-runtime.mjs` now builds a checked dependency closure inside `review/runtime/`, with local fonts and theme tokens. The generated modules contain pure model logic only, without app/storage/backup entry points. An archived-main browser regression proves a still-old installed app can open the new gallery, interact and return to its unchanged old journal without an app update. Exact hashes are in `review/runtime-manifest.json`; run the generator with `--check` after any source change.

The gallery also preserves a scrolled journey across node selection, traps dialog focus and restores its opener, validates numeric inputs without replacing the active editor and honors reduced motion/transparency. Physical iOS/Android, WebKit, OS keyboards, music ducking and installed shortcut-cache refresh remain unverified. AUDIO.md and ICONS.md record platform-specific evidence and limits.

## Approved implementation

The selected **Focus B · Tree A · Buttons A · Today B** interfaces are integrated in the actual 0.11 development app. Independent audio repairs, approved-icon assets, inert additive preferences and the narrow schedule-identity correction are retained. See IMPLEMENTED.md and STATUS.md for behavior and executed verification. Nothing has merged into main.
