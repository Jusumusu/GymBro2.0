# Optional exercise variation progression

This phase adds independent graph data, pure recommendation/confirmation helpers and three isolated review prototypes. The application’s existing load/repetition/RIR engine is unchanged. The map’s final app interface still requires the user’s design selection.

## Catalog and relationships

`src/exercise-variation-graph.js` exports:

- `VARIATION_GRAPH`: recursively frozen `{version:1,nodes,edges}`. Nodes contain only `exerciseId`, `familyId`, specific `setup` keys and coaching `considerations`. Edges contain `id`, `from`, `to`, `kind`, `label`, `rationale`, `minimumExperience` and `prerequisites`.
- `variationNode(state, exerciseId)`: returns graph metadata joined to the authoritative stock exercise’s name, equipment, pattern, primary muscle, secondary muscles, difficulty and load convention; otherwise `null`. It returns no node when a custom exercise shadows that stock ID.
- `variationRelations(state, exerciseId)`: returns outgoing edge copies with a resolved `target`. A custom shadow at either endpoint removes that relationship. Unknown IDs return an empty list.

There are 20 existing active stock IDs and 32 directed edges, including reverse relationships. No exercise definition, stock ID, contribution classification, personal record or session is duplicated.

| Family | Existing active IDs | Relationship |
| --- | --- | --- |
| Push-ups | `gb-incline-pushup`, `gb-knee-pushup`, `pushup`, `gb-decline-pushup` | Incline or kneeling → optional floor; floor → optional feet-elevated branch; incline/kneeling are also unranked alternatives. |
| Core | `gb-captains-knee-raise`, `gb-hanging-knee-raise`, `gb-hanging-leg-raise` | Forearm-supported/hanging are alternatives; hanging knee → optional longer-leg lever. |
| Squat | `body-squat`, `goblet`, `gb-kb-goblet-squat`, `squat` | Bodyweight → dumbbell or kettlebell loading branches; goblet/barbell are alternative setups, without an implied universal ranking. |
| Split squat | `gb-body-split-squat`, `db-split-squat`, `gb-bulgarian-split-squat` | Optional external-load and rear-foot-elevated branches. |
| Pull-ups | `pullup`, `gb-chin-up`, `gb-neutral-pullup` | Grip alternatives, with separate records and no universal harder/easier order. |
| Calf | `calf`, `gb-single-leg-calf`, `gb-db-calf` | Single-leg or external-load branches. |

`progression` means an optional change that can increase demand under a suitable setup, not that the target is always harder, better or required. Every such edge has a reverse `regression` relationship described as an optional simpler setup. `alternative` edges are unranked and reversible. Nothing is locked by the graph.

Specific setup keys supplement the profile’s coarse equipment selection: `stable-raised-surface`, `stable-foot-platform`, `captains-chair`, `pull-up-bar`, `underhand-pull-up-bar`, `parallel-pull-up-handles`, `squat-rack`, `safeties-or-spotter`, and `balance-support`. A profile selecting Bodyweight does not prove a pull-up bar exists.

The illustrative assisted → less-assisted → unassisted pull-up pathway is intentionally absent. Assisted exercises remain in `PREPARED_SPECIAL_EXERCISES`; the active repetitions logger cannot safely interpret an assistance setting as resistance. Weighted pull-ups use the existing `pullup` identity and its existing added-load progression. There is no invented weighted-pull-up stock definition. Timed holds and bands also remain inactive. A floor bent-knee → straight-leg raise pair was not invented; the graph uses the verified hanging knee/leg IDs instead.

## Preferences and backward compatibility

`src/smart-preferences.js` owns defaults, strict validation and migration; `src/extensions.js` integrates them. The property is optional in old journals and defaults to off:

```js
state.upgrade.variationProgression = {
  version: 1,
  enabled: false,
  exercises: {},               // exerciseId -> boolean
  pathways: {},                // source exerciseId -> outgoing edge ID
  dismissals: []               // [{id: edgeId, until: null | 'YYYY-MM-DD'}]
};
```

The global switch must be on. Within that opt-in, an absent exercise flag permits suggestions, `false` opts that exercise out, and `true` opts it back in. Per-exercise `true` never overrides the global off switch. `until:null` dismisses indefinitely; a date postpones through that local calendar date, inclusive. An expired postponement permits reconsideration. A selected pathway narrows recommendations to that edge. An unknown/stale edge requires review rather than silently selecting another branch; a selected alternative/regression produces no harder-variation suggestion.

Stale exercise/edge preferences are preserved for compatibility, but they do not attach assumptions to unknown or custom identities. The preference data travels inside existing JSON/encrypted backups without changing history. See [DATA_SAFETY.md](DATA_SAFETY.md) for shared validation, merge and restore behavior.

## Recommendation API

`src/variation-progression.js` exports:

- `VARIATION_EVIDENCE_RULES`: frozen `{sessions:3,windowDays:42,maximumGapDays:20,minimumRir:2}`. These are conservative product heuristics, not validated readiness thresholds.
- `variationPreferences(state)`: returns independent nested copies of the stored version-1 preference or a fresh default. Call against validated application state; it does not migrate or write it.
- `recommendVariation({state,exerciseId,prescription,now=new Date(),review=null,readiness=null,targetRir=null})`: pure variation suggestion API.
- `replacePlanVariation(state, request)`: pure, explicitly confirmed replacement of one future-plan row, described below.

`now` accepts a `Date` or local calendar `YYYY-MM-DD`. A `Date` respects its exact timestamp; a calendar date includes that local day. Supply it explicitly for deterministic tests/previews. `prescription` uses the existing `{exerciseId?,sets,min,max,repTargets?}` shape and must belong to the requested identity when `exerciseId` is present. Optional current `readiness` is 1–5 and stays separate from RIR; `targetRir` is 0–10. Invalid supplied values are rejected.

Optional current explicit review:

```js
review: {
  date: '2026-12-09',            // must equal the recommendation's local date
  exerciseId: 'pushup',         // must equal the source identity
  comfort: 'comfortable',       // 'discomfort' blocks a harder suggestion
  control: 'controlled',        // 'needs-attention' blocks it
  rangeOfMotion: 'comfortable', // 'uncomfortable' blocks it
  comparableSetup: true,       // user confirms comparable recent setup/range
  availableSetup: ['stable-foot-platform'],
  reviewedExerciseIds: ['gb-decline-pushup'],
  restrictionsReviewed: true   // required only when profile restrictions exist
}
```

This review is explicit caller-provided user input, not a new persistent clinical assessment or an inference from performance. The app currently has no structured technique, ROM, platform-height, assistance or body-mass-per-set evidence. A generic saved `good` feedback category does not fill those gaps. Old/mismatched reviews cannot authorize a current recommendation. Callers must never populate positive fields merely because a set was logged.

The result contains:

```js
{
  status, exerciseId, reason,
  suggestions: [],        // qualified optional progression edges only
  alternatives: [],       // unranked exploration, not a harder recommendation
  regressions: [],        // optional simpler setups, no failure/achievement event
  evidence: {requiredSessions:3, comparableSessions:0, dates:[]},
  confidence: 'insufficient', // 'limited' only for a consider result
  changesPlan: false,
  candidates: []          // present after candidate review, with individual reasons
}
```

Statuses are `disabled`, `unsupported`, `no-progression`, `insufficient-data`, `review`, `continue`, `consider`, and `dismissed`. An explored edge includes `availability:{status,reason,missing?}`. Candidate `status` is `consider`, `review`, or `dismissed`. These states explain evidence or a review requirement; they do not deny the user access to an exercise. There is no numeric readiness score.

The conservative evidence gate checks the three latest eligible exposures within 42 days, on distinct dates. It does not cherry-pick older successful exposures around a recent mismatch. Each must match the current set/rep/per-set-target prescription and exact working/failure-slot count. Every counted slot must be a completed, unskipped, undeferred `working` set with valid recorded load/reps, the reviewed rep ceiling, and RIR of at least 2 (or the stricter current target). All compared recorded loads must match within 0.001 kg.

Duplicate session IDs cannot inflate evidence; conflicting copies are discarded. Multiple workouts on one day contribute at most one exposure, with the latest used. Repeated exercise blocks aggregate within one exposure and cannot masquerade as separate sessions. Future dates/timestamps, the active edited session, unfinished sessions, intentional time adaptations and recorded lighter-block sessions are excluded. Warm-ups and drop sets are excluded; failure/unfinished/skipped/deferred working slots cannot qualify. Missing RIR is insufficient for this optional feature and remains optional in the existing overload engine. A gap of three weeks requires baseline review.

Current low readiness, recent negative exercise feedback, discomfort/control/range concerns, missing specific equipment, exclusions, unreviewed restrictions, missing source/target review and skill considerations prevent harder suggestions. The longer-leg hanging branch requires experience review below intermediate; it does not lock the exercise. A relevant active lighter/reference-load block or intentionally shortened workout stays authoritative. Negative target feedback also requires review. Dismissing a feedback reminder is not treated as proof that discomfort resolved.

A `consider` result offers a choice between the existing load/rep progression and trying a reviewed variation at its own manageable baseline. It does not prescribe both changes together. Continue calling the authoritative existing `recommendationFor` path for load/repetition/RIR guidance; this API does not replace it or apply a load.

## Confirmed future-plan replacement

```js
const next = replacePlanVariation(state, {
  planId: 'upper',
  exerciseIndex: 0,
  fromExerciseId: 'pushup',
  toExerciseId: 'gb-decline-pushup',
  prescription: {sets:2,min:6,max:10}, // explicitly reviewed targets, not a universal prescription
  confirmed: true
});
```

Only literal `confirmed:true` authorizes a change. Missing/false/truthy-string confirmation throws before any write. The helper verifies the exact plan row and expected source identity, an active collision-safe graph relationship, and a valid reviewed target prescription. A stale row, unrelated/unknown/custom-shadowed target or missing target prescription is rejected. Manual confirmed alternatives and regressions are allowed without passing the harder-suggestion gate.

It returns a new state/plans/changed-plan/changed-row, validates the result, and never mutates the input. Generic warm-up/rest/group/strategy choices are retained unless explicitly replaced; source-specific per-set targets are removed unless supplied in the new reviewed prescription. Source-specific loads and other unknown row metadata are not transferred. Existing sessions, active draft, custom definitions, source/target histories, personal records, feedback, preferences, rules, blocks and schedules stay intact. Unchanged state branches are structurally shared; the caller must treat state as immutable. No save is performed: the caller must persist the confirmed result through the normal store.

Because current plan rows have no stable row IDs, integration must show the exact row and retain the expected index/source when requesting confirmation. This guard catches a changed source at that position. The actual app integration should also re-review if a plan is reordered or edited while a confirmation is open.

## Review-only interfaces

`docs/smart-progression/review/progression.js` exports the agreed gallery contract: `concepts`, `createState()`, `view(model,concept)`, `act(model,action,element)`, and `input(model,field,value)`. All actions/inputs use `pv-` prefixes; CSS is scoped under `[data-area=progression]`. It reads shared `--accent`, `--text`, `--muted`, `--surface`, `--line` tokens.

A is a vertical branching tree; B is a compact horizontal journey (recommended for daily phone use); C is a tappable network with an optional next-path emphasis. All three use the same real push-up IDs and synthetic fixture: three completed floor exposures, one earlier incline session, and one separately saved incomplete feet-elevated attempt. The initial global switch is off. Nodes are browsable, suggestions require the explicit review checks, and plan change has a separate review → confirmation → applied sequence using the pure helper. Postpone and reset affect only the in-memory gallery fixture. The fixture’s records are labeled synthetic; no user journal is read or written.

These prototypes remain as review history. The user selected Progression Tree A on December 11, 2026; variation-ui.js and variation-controller.js now integrate it with the real library, saved programs and settings. See IMPLEMENTED.md and STATUS.md for actual browser evidence and preservation checks.

## Exercise-science limits

Progressive overload, specificity, repeatable technique, manageable increments and individual goals inform the design. ACSM’s general progression guidance is useful context ([2009 position stand](https://pubmed.ncbi.nlm.nih.gov/19204579/)), but it does not validate a three-session/2-RIR variation test or an app’s ability to assess technique. Those thresholds are explicitly product policy.

RIR is subjective, especially with unfamiliar tasks. Identical external kilograms do not establish identical joint loads, body mass, range, grip, assistance or effort. Self-reported comfort/control and a comparable setup improve context but do not prove safe physical readiness. New leverage, support, balance, loading position and equipment all change the task. Variation changes are optional tools, not required achievements; simpler work can be appropriate without representing failure. Do not progress through pain or discomfort, and do not present this system as medical or professional clearance.

## Executed focused checks

`node --test tests/variation-progression.test.mjs tests/variation-review.test.mjs` passed **29/29** on this development branch. Coverage includes graph identities/branches, default opt-out/per-exercise flags, deterministic repeated evidence and exact/date cutoffs, historical separation, all main evidence gaps, equipment/feedback/experience/comfort, pathways/dismissals, custom collisions, unchanged existing engine output, explicit pure replacement, valid gallery fixtures and the gallery’s actual staged action handlers. This is unit-level verification; no claim of real-device testing is made here.
