# Approved 0.11 implementation

The user selected **Focus B · Progression Tree A · Button Interactions A · For Today B** on December 11, 2026. The actual application now uses those designs on `feature/smart-progression-mobile-refinement` / PR #9. The preceding main release was 0.10.0 (`5bb99b1`); the user authorized 0.11 main publication on December 30, 2026. See RELEASE.md for release verification. These are real journal-driven screens, not the fictional review models.

## Focus B — Performance Minimal

One quiet performance card contains the current set, precise weight/repetition/optional-RIR fields, completion and actual last-session comparison. A vertical set list retains warm-up, working, drop, failure and skipped entries. The bottom exercise picker, previous/next gestures, existing menu, notes, supersets, time adaptation and training-block details remain accessible. The shared rest clock/audio and completion alert stay authoritative.

The existing viewport controller keeps inputs reachable at small heights and large text. Focus-specific 8px scroll margins correct the legacy normal-workout 110px margins inside its bounded scroller. Set selection stays filled and readable rather than placing an opaque traveling highlight over its labels; existing exercise-navigation motion remains. In-place saves/timer painting retain active input nodes and exact stored values. See FOCUS_APPLIED.md.

## Progression Tree A

Open a supported movement in the Exercise Library or choose **Progression map** on a saved-program card. Settings → Training contains the global switch. Tree nodes use the existing verified graph: push-up, core, squat, split-squat, pull-up and calf families. Custom IDs that shadow stock IDs receive no stock relationship assumptions. Current/related/performed states reflect actual records, with separate histories and no universal difficulty or muscle-readiness score.

Browsing is available while suggestions are off; both global and per-exercise opt-out remain authoritative. Preferred pathways, postponements and dismissals use the already validated additive preferences and normal backups. Recommendation evidence stays conservative and explanatory; user checks are current review data, not inferred technique.

Changing a future program requires an adjacent verified relationship, an exact saved-plan row, explicit setup/comfort review as applicable, new sets/min/max targets and a final confirmation. Current sessions and drafts remain unchanged. Stale rows, custom shadows, changed programs, date rollover, opt-out and duplicate confirmations are guarded. Generic rest/group/warm-up/strategy choices are retained while source-specific loads/rep targets do not transfer. Multi-step dialogs restore the original opener, resolving its new DOM node after a save redraws the plan.

## For Today B — Quiet Workout Card

The home card reads the actual local recommendation engine. Existing active drafts still open straight into their workout. With no draft, the card respects explicit day choices, pending schedules, completed/declined work, training preferences, active blocks, established weekdays/rotations and an honest saved-workout fallback. Why/choose/not-now controls remain advisory. A temporary override explains any different saved pin and requires an explicit action to replace it. Start empty remains in the chooser.

Starting rechecks the current local date, expected plan and actual latest state inside the existing save queue. It creates the draft once and attaches an unambiguous scheduled occurrence in the same transaction. The card and chooser display the same block-adjusted set count that startWorkout will create; Why this also names the block when a schedule or explicit choice is the stronger recommendation source. Existing blockPlan targets and normal load recommendations remain in use. Removed plans cannot silently become empty workouts, and a draft started by an earlier queued action is never overwritten. Completed/rest/empty states avoid a misleading repeat prompt. Date changes refresh visible idle home screens without interrupting an active workout. See DAILY_UI.md and DAILY.md.

## Button Interactions A — Minimal Premium

Shared primary/secondary/quiet/navigation/completion controls use restrained 100ms press scale and 120ms surface transitions. The individual CSS scale composes with existing positioning and gesture transforms. Focus outlines remain visible; reduced motion removes the added scale and transitions. Busy controls report aria-busy during actual work, disabled controls reject repeated dispatch, and forms reject duplicate submissions. There are no artificial save delays or new haptic settings.

## Retained independent repairs and data boundaries

The four confirmed audio lifecycle repairs, short feature-detected transient audio session, approved Aperture v2 Apple/standard/maskable assets and metadata corrections remain. External music ducking, Bluetooth and OS shortcut refresh are not promised. No persistent foreground blur reproduced, so approved header appearance was retained. Calendar completion uses stable plan identities; ambiguous legacy occurrence keys remain guarded without a structural key migration.

Core schema/backup versions, custom IDs, exercise records, PR separation, body data, photos, units and preferences are preserved. Production and preview retain separate journals, writer locks, workers and caches. Verification uses synthetic data and actual Chromium services; physical iOS/Android, WebKit, mobile keyboards and OS media behavior remain unverified. Exact executed results/build hashes are in STATUS.md and retained artifacts.

## Preview access

The previous private Site reports native publication success but the user's Chrome shows ERR_FAILED at its root. The Cloud published network policy rejected access to that hostname, so its live reachability is unresolved. Publication receipts alone are not presented as proof that this user can open it. Source, retained app captures and a local composed preview remain reviewable. The user authorized this release’s normal merge on December 30, 2026.
