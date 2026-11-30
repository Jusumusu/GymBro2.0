# Approved Focus C and Timer B implementation

The real workout now uses the selected Balanced Training Panel: exercise context, a concise previous working-set result, a solid current-set editor, completion action, a set queue, the shared rest timer and Previous/Next navigation. The selected Simple Dropdown toolbar supplies the secondary workout actions. The existing required-work navigation and progress remain connected to the canonical workout calculation.

The phone layout uses the actual visible viewport. Short screens condense the exercise jump strip and show a horizontal queue, keeping kg, reps, optional RIR, completion, timer and essential navigation together at 320×568. The numeric fields retain at least 44 px targets. Larger text, unusually long content and a reduced keyboard viewport use an internal scroll region. Input visibility adjusts that region without moving the document. Feedback, block targets, supersets and time-adaptation restoration remain available in the same workout.

`refreshFocusPanel()` retains the Focus surface, gesture stage and current editor on commits involving the same exercise/set. It changes the editor when the selected set changes and retains keyboard focus on exercise/set navigation. This lets the motion controller animate the existing surface and keeps the current input alive during timer adjustments and dismissal. The existing data fields, record/set IDs, actions, autosave, controllers and persisted timer deadlines remain authoritative.

The existing `#rest-timer` becomes Timer B's Compact Floating Alert at expiry. It shows a large immediate **Dismiss Alert** action. Focus reserves the panel's measured height above essential exercise navigation. On the shortest screen its supporting message remains available to assistive technology while the concise title and action stay visible. Normal Workout adds scroll clearance so first and final fields can be brought above the alert. Dismissal uses the existing action and preserves the selected exercise, entries and typed values. No additional timer, interval, alert system or audio context was introduced.

## Actual verification

Run `node tests/browser-interactive-focus-applied.mjs`. It uses two fresh synthetic Chromium profiles, separate light/dark journals under an isolated `/preview/` source server, and dedicated ports 5365/9435 and 5366/9436.

The 12 grouped browser checks cover:

- All primary Focus controls fitting 320×568, 360×640, 375×667, 390×844, 414×896 and 430×932 in both themes.
- A live persisted deadline expiring without replacing the stage/input, measured floating-panel reservation, native touch dismissal and unchanged set data.
- Logging 62.5 kg × 9 reps with blank optional RIR, completing the actual set and navigating exercises while retaining journal history/programs/measurements.
- 150% root text and a 320×360 reduced keyboard-height simulation, including simultaneous expired timer and focused input, through contained scrolling without document movement.
- First and final Normal Workout fields remaining reachable above the completion panel.
- Warm-up, skipped drop, failure and superset selection retaining values/types, with warm-up completion excluded from required-work progress.

Screenshots and measurements are in `artifacts/interactive-3d/applied-focus/`. The actual short light/dark idle and expired states, large-text fields, reduced-height input and Normal completion panel were visually inspected. Relevant existing timer, controller, required-progress and advanced-integration tests also passed (51 tests).

This validates Chromium's rendered app, synthetic touch and viewport behavior. It does not certify a physical iPhone/Android keyboard, VoiceOver/TalkBack or installed-PWA hardware behavior. Existing platform audio limitations remain as documented in the timer audio investigation. No main merge is authorized or performed.
