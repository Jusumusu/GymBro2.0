# Selected For Today B

The user selected **For Today B — Quiet Workout Card** on December 11, 2026. `src/daily-ui.js` and `src/daily-ui.css` implement the actual state-driven presentation with the approved Aero tokens. The card shows the actual saved workout, source, reason, exercise/set counts, a deliberate start, an override and optional day pin. It does not estimate a duration from the profile's desired session length.

`dailyWorkoutModel(state, options)` and `dailyRecommendationView(state, options)` accept `{date, selectedPlanId}`; the view also accepts a temporary `declined` flag. The model returns the pure engine's `recommendation`, cloned `plan`/`draft`, display metadata and valid current-day pin state. The root app retains its existing active-workout early return, weekly summary, program cards and start-empty flow. `dailyPlanPicker()` and `dailyWhyView()` provide real dialog content without changing state. Selecting a saved plan is distinct from starting it; the picker also offers an explicit Start empty action.

`dailyStartSelection(state, {date, selectedPlanId, expectedDate, expectedPlanId})` must run against the latest state inside the existing serialized save operation. It rejects changed dates/suggestions, removed or completed plans and a newly opened draft. Its return value includes the actual plan, recommendation, block identity and schedule kind/source identity. A colliding legacy occurrence string is never assigned as `scheduledOccurrenceId`. The root app remains responsible for the existing `blockPlan`/`makeDraft` flow, not a second draft builder.

No presentation function writes preferences, deletes stale references, starts workouts, substitutes plans or changes existing records. Clearing/pinning is handled only by explicit root actions. `Not now` is a temporary presentation choice. Rest/completed states retain explicit access to other workouts; completed plans are not prompted again through the recommendation picker, while deliberate extra training remains available in Programs.

Executed checks:

- `node --test tests/daily-ui.test.mjs`: **10 passed**. Covers display states, stale/deleted day pins, decline/restore, fresh-start guards, exact schedule identity, collision guards, plan identity, output independence and escaping.
- Scoped actual Chromium rendering with the full current app stylesheet stack: **42 card states** (suggested/rest/empty, seven widths, both themes), **28 choose/why dialog states**, no horizontal overflow, card controls at least 44px and zero runtime exceptions. Synthetic fixture only. Results and four captures are in `artifacts/smart-progression/daily-b/`.

The scoped rendering harness certifies the component and shared styles, not end-to-end root-controller integration, physical devices or the unreachable hosted Site. Those need the final application regression checks.

## Final count consistency

The card and chooser use the same pure blockPlan transformation as the actual start transaction for working-set counts. The saved base plan remains untouched, and Why this records the current block target context even when a schedule or explicit choice determines the selected plan. The full unit run executes all 13 daily UI checks, including a frozen-state comparison against the actual prepared session count.
