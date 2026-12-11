# Smart progression preference compatibility

This change adds two inert preference objects to the existing `upgrade` extension. Core state remains schema 1, the extension remains version 1, and native backup exports remain format version 2. Both existing native backup versions 1 and 2 remain accepted.

```js
upgrade.variationProgression = {
  version: 1,
  enabled: false,
  exercises: {}, // exercise ID -> explicit boolean
  pathways: {},  // exercise ID -> relationship edge ID
  dismissals: [] // {id: edge ID, until: null or YYYY-MM-DD}
};
upgrade.dailyWorkout = {
  selection: null // or {date: YYYY-MM-DD, planId: saved plan ID}
};
```

`src/smart-preferences.js` owns these defaults, validation and copying. Its public exports are `SMART_PREFERENCE_LIMITS`, `variationProgressionDefaults`, `dailyWorkoutDefaults`, `validateVariationProgression`, `validateDailyWorkout`, `validateSmartPreferences`, and `migrateSmartPreferences`.

## Migration and behavior

`defaultUpgrade()` supplies fresh defaults for each journal. `migrateState()` supplies a missing preference object without modifying its input, and copies supplied preference records, dismissal entries and daily selections into fresh containers. Repeated migration keeps the same values. Existing extension defaults and the historical canceled-schedule migration remain unchanged.

Default migration changes serialized state only by adding the two preference objects. It changes no existing workout, plan, draft, exercise ID, unit, completed set, RIR value, note, custom exercise, goal, schedule, body record, appearance setting, Coach preference or achievement. Variation progression stays off and the daily selection stays empty. This migration does not run recommendations, replace exercises, start workouts or add app controls.

Valid references to deleted, unavailable or future exercises, relationships and plans are retained. Expired dismissals and future dates are retained as well. Preserving a stored reference does not make it usable: the recommendation modules must check the current date, opt-in flags, catalog identity and current saved plans before using it. Each exercise variation continues to have its own historical exercise ID and performance records.

## Validation and backup boundaries

Old journals may omit either preference object, or the entire `upgrade` extension. Supplied objects must contain the complete documented shape. Validation rejects unsupported variation versions, nonboolean opt-in flags, empty or overlong IDs, invalid calendar dates, duplicate dismissal IDs and unexpected fields. Each exercise flag map, pathway map and dismissal list is limited to 2,000 entries; exercise and plan IDs to 100 characters; relationship IDs to 200 characters. IDs must have no leading/trailing whitespace or control characters.

Records must contain enumerable own data properties and have an ordinary or null prototype. Inherited values, getters, symbols, hidden properties, sparse dismissal arrays and the reserved names `__proto__`, `constructor` and `prototype` are rejected. Invalid supplied preferences fail validation before a native backup reaches restoration; they are never silently replaced with defaults.

The existing generic `exportBackup()` and `parseBackup()` transport and validate these fields through the normal state snapshot. No special export filter, backup rewrite or import-time reference cleanup is needed. Storage transactions, photo handling, recovery snapshots, database names, writer locks, worker/cache scopes and production/preview separation are unchanged. No deployed production browser storage was opened for this work.

## Verification

- `node --test tests/smart-preferences.test.mjs`: 15 passed. Covers fresh defaults, frozen-input migration, repeated migration, exact existing-field preservation, custom IDs including an expanded-catalog collision, separate historical exercise IDs, unfinished drafts, old backup versions 1/2 with and without extensions, new-preference round trips, retained stale/future references, limits and malformed/prototype-oriented inputs.
- `node --test tests/upgrade.test.mjs tests/legacy-import.test.mjs tests/advanced-training.test.mjs`: 110 passed. Includes existing native/encrypted backup checks, legacy merge preservation, progression behavior and advanced draft handling.
- `node tests/browser-smart-progression-upgrade.mjs`: 9 actual mobile-size Chromium checks passed with zero runtime errors. The suite independently archives released main `5bb99b1f76896256b080a302c0be532feb2d76b9`, verifies production `f9a1b49abb18` and preview `1356c7c95c7a`, and builds the current candidate in a private temporary source tree. It uses Pages-shaped `/GymBro2.0/` and `/GymBro2.0/preview/` paths and a fresh browser profile. Shared `dist/` and `review-site/` are never used or changed.

The successful browser receipt upgraded the exact old preview to **0.11.0 preview / `cd6daff57e35`**. Publication produced a notice without reloading the old document; the actual updater displayed preview release notes and waited for the install button. After installation, saving the existing appearance unchanged through the real app persisted only the two new opt-out defaults. Removing only those defaults yielded an exact deep match with every preexisting field. The fixture includes 13 sessions, distinct knee/leg-raise exercise records, three plans, two custom IDs including a stock-catalog collision, an unfinished draft and paused rest timer, recurring schedules/exceptions, a training block, goals, readiness, Coach data, body records and one private photo. Canonical hashes of all preexisting fields match before and after, as do the original photo bytes.

The updated preview restarted offline with its journal/media, rendered the licensed GLB on the first Anatomy visit offline, and fetched every revision-v2 icon/manifest with the new release's expected SHA-256. Chromium parsed the separate preview manifest identity. Photo-inclusive native backup checks imported the old backup and round-tripped an opt-in snapshot with per-exercise flags, selected pathways, dismissals and stale/future references without changing the stored journal. Returning offline to production verified its unchanged release, journal, photo, active worker, every cached response digest and every served production file.

Evidence is in [`artifacts/smart-progression/upgrade/`](../../artifacts/smart-progression/upgrade/): `results.json`, the exact `candidate-release.json`, `inputs.json` with every copied input's byte count/SHA-256, and three screenshots. The tested runtime input digest is `928c59487a41e2ff26d97dd2cd4992cf515b853a94711a5dd58e9504ea4657c4`; the source tree had **no differing runtime inputs at suite completion**. Subsequent runtime edits require a new run. The harness closes its own browser/server and removes its private temporary builds.

All fixtures are synthetic. Desktop Chromium's mobile viewport and real IndexedDB/service workers were exercised; physical iPhone/WebKit/Android installation, operating-system icon refresh and the deployed production upgrade remain unverified.
