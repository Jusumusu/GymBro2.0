# Local daily workout recommendations

`src/daily-workout.js` exports `recommendDailyWorkout(state, date, options?)`. It reads existing local journal data and returns an advisory value. It never starts a workout, changes a plan or schedule, migrates state, writes storage, contacts a service, or reads the system clock.

The real home screen now uses the selected Quiet Workout Card B through daily-ui.js and the shared app start transaction. Existing active drafts still open directly in their workout. The isolated review retains fictional data and this same pure function. See DAILY_UI.md and IMPLEMENTED.md for the actual integration.

## API

```js
const recommendation = recommendDailyWorkout(state, today());
// A caller can temporarily select another saved plan:
const override = recommendDailyWorkout(state, today(), {selectedPlanId: 'saved-id'});
```

Pass the app's local `YYYY-MM-DD` calendar value. A `Date` is also accepted and converted using its **local** getters. Timestamps encoded as strings are rejected rather than silently treated as UTC dates. Calendar arithmetic uses the existing validated UTC-noon date helpers, so week boundaries and daylight saving do not shift stored workout dates. Invalid dates throw.

Every result has this shape; identifiers without a relevant value are `null`:

```js
{
  date: '2026-12-09',
  status: 'suggested',
  planId: 'saved-plan-b',
  source: 'schedule',
  reason: 'Scheduled for today.',
  occurrenceId: 'weekly@2026-12-09',
  draftId: null,
  blockId: null,
  evidence: {
    kind: 'recurring', sourceId: 'weekly', seriesId: 'weekly',
    originalDate: '2026-12-09', time: '18:00', pendingCount: 1
  }
}
```

| Status | Caller behavior |
| --- | --- |
| `suggested` | Look up `planId` in the current saved plans; offer an explicit start or another plan. |
| `resume` | Offer the current `draftId`. Its saved plan may have been deleted; the draft still exists. |
| `completed` | Acknowledge recorded work; keep other saved plans available without prompting the same plan again. |
| `rest` | Show the reason and optional access to plans; do not imply a workout is required. |
| `empty` | Offer program creation or an empty workout. |

`source` identifies `draft`, `selection`, `schedule`, `completed`, `preference`, `block`, `routine`, `weekday`, `rotation`, or `fallback`. `evidence` contains actual dates, IDs, observed cycles, or preference values. It contains no probability or confidence percentage. The result contains fresh JSON data and no references to mutable journal objects.

For a scheduled suggestion, preserve `evidence.kind` and `evidence.sourceId` when routing a start through the existing schedule controller. Arbitrary user IDs can make the legacy concatenated `occurrenceId` ambiguous; that string alone is insufficient to distinguish those rare source collisions. The recommendation never resolves such a collision by assigning a completion to an arbitrary source.

## Selection and safety order

1. An active draft is returned for resumption. Existing app behavior requires finishing or discarding it before starting a different workout.
2. A valid caller selection, or the stored selection for this exact day, wins. A plan already completed today is not prompted again.
3. An active scheduled occurrence for today wins. When several remain, order by local time (untimed first), kind and stable source identity. Another explicitly scheduled plan can remain available after one workout is completed.
4. If work is already recorded today and there is no further explicit selection or pending schedule, return `completed`.
5. A skipped, canceled or moved-away occurrence prevents a weaker habit or block suggestion from recreating today's declined session. An explicit selection or another pending occurrence still works.
6. Respect explicit preferred nontraining days. A deliberate day selection or active schedule can override this preference.
7. Choose within the current active block, then consider stable historical days without training, a strong weekday pattern, and a verified recent rotation.
8. Retain the released first-saved-plan fallback, with neutral wording: “A saved workout, whenever you are ready.” No saved plans produces `empty`.

The minimal additive preference is `upgrade.dailyWorkout = {selection: null}`. A selection has `{date, planId}`. Computation ignores stale, future or deleted-plan selections without deleting them. `{selectedPlanId: null}` bypasses a stored selection for that call. No preference is required to receive recommendations. The caller remains free to ignore a result, select any other plan, clear a pin or start an empty workout; all starts remain deliberate actions.

## Existing data audit

- Released home behavior uses `state.plans[0]`; it does not store a preferred plan.
- Saved sessions use stable `planId`. Dates, optional `scheduledOccurrenceId` and block snapshots are already available.
- Original v3 imports can lack `planId`. They contribute a plan identity only if the saved plan name and complete exercise/prescription snapshot match exactly one plan. Names alone cannot identify a plan, and a dangling non-null ID is never reattached to a similarly named replacement.
- Recurring rules support weekly weekdays, bounds, stopped dates, family-preserving future splits and occurrence exceptions. One-time entries support canceled flags and accepted reschedules. Today's expansion follows those existing semantics, including moved occurrences whose original rule has since ended.
- The shared calendar and recommendation now resolve completion identity through stable plan IDs. Legacy records without IDs require a unique full saved name and exercise/prescription snapshot. The narrow fix prevents a different plan with the same name from completing a schedule; it does not rewrite records. Legacy concatenated occurrence keys remain unchanged. Ambiguous keys are detected conservatively, and no completion is assigned to an arbitrary source.
- Blocks contain associated `planIds` and weekly targets, **not a prescribed dated session sequence**. Active block candidates stay within surviving members. A unique saved `suggestedDays` match is preferred, then a learned member weekday or verified member rotation, then the first surviving member. The wording is “From your current training block.” `blockWeek` supplies pause-adjusted week evidence. Existing `blockPlan` applies the block's real targets when a caller starts it; recommendations leave plan prescriptions untouched.

## Pattern rules and limits

Weekday evidence uses at most 56 days. A plan needs at least three distinct matching dates spanning at least two weeks, at least half the observed training dates on that weekday, and at least 70% of the recency-weighted observations. Weights halve every 14 days; this is a ranking rule, not a probability. At least two of the most recent three observations must include the candidate, and the latest matching date must be within 21 days. Multiple records on one date do not manufacture multiple weekday votes. Sustained changes gradually replace older habits.

A rotation needs at least six observations and at least two complete repetitions of a cycle containing two to six plans. Two-plan cycles therefore need three repetitions. Unknown/deleted plans and different plans logged on the same day break the sequence instead of disappearing from it. A last observation older than 14 days cannot establish a current rotation.

Historical nontraining-day hints require at least six distinct recent training dates spanning three weeks. A repeated absence on a weekday is used only when at least 80% of recent training falls on regularly repeated weekdays. Very regular spacing can also show an optional day between workouts. Preferred training days and direct schedules remain stronger signals. Missing schedules alone never imply that every other day is a rest day, and a neutral fallback never claims to predict today's behavior.

These rules are intentionally conservative. Irregular training, sparse history, ambiguous imports and newly changed habits can produce a neutral fallback. No result is a physiological recovery judgment, and no plan receives an automatic start or edit.

## Verification

Run `node --test tests/daily-workout.test.mjs`. The suite covers brief scenarios A–H and actual validated app state shapes, including day pins, active drafts, completion guards, explicit rest preferences, historical nontraining days, schedule status/deferral, recurring family splits and bounds, deleted/renamed/custom identities, legacy snapshots, source key collisions, local midnight/DST and deterministic immutable results.

The three review concepts live in `review/daily.js` and `review/daily.css`: A inline lead, B compact workout card, and C calendar-led recommendation. Their scenario selector and explicit simulated start use fictional in-memory journals; they do not access production storage.
