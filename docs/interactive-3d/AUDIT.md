# Interactive anatomy and workout refinement — audit

Date: November 26, 2026. Released baseline: main `beaa51fd0eb73a2e82e7f7bed968318df4451d87`, version 0.9.0, production build `2be4050f23d5`, preview build `1e687983695b`. The completed preceding feature branch is gone remotely; an obsolete local remote-tracking name is not an unmerged branch. The unrelated local `work` branch is retained.

Work is confined to `feature/interactive-3d-muscle-map-focus-refinement`. The new development preview is 0.10.0. No main merge is authorized. The complete user brief is preserved verbatim in BRIEF.md; the supplied medical-anatomy screenshot is an appearance reference, with no asset redistribution rights inferred.

## Existing behavior and confirmed defects

- The approved Athletic Atlas is a selectable 2D SVG with front/back controls and canonical fourteen-group history. It remains the actual application map until the user chooses a 3D design. The review must use real independent volumetric mesh geometry, not a rotating illustration.
- Gains `progressView()` appends a complete `weeklyCheckInView(state)` even though route `#review` already owns the dedicated review and historical controls. Remove only the duplicate call; retain shared review logic, the workout teaser and saved data.
- The Gains distribution bars read only `counts[m].direct`, while `muscleSets()` already calculates weighted indirect and stabilizing work. Fix the presentation using the same canonical calculations; do not inflate or rewrite historic records. Existing squat metadata supports significant Glutes and Adductors; it does not model Hamstrings. The RDL is the separate direct-Hamstrings example.
- Charts share `ui.js` and `chart-inspection.js`. Tooltip values use raw String(value), while observed bounds show two decimals. Format display with one locale-aware decimal; preserve raw records and chart coordinates. Existing drag capture and vertical-page-scroll fixes must remain. Tooltip instances currently lack an outside-interaction lifecycle.
- Rest alerts use one deadline tracker and a gesture-armed Web Audio context. A commit calls `restAlerts.tick()` between clock ticks; the existing non-running branch silences a just-started completion signal. An asynchronously resuming/interrupted context can also consume a cue while unavailable. Repair lifecycle and test scheduling/cancellation without inventing background-app music control.
- Existing Focus has a contained swipe carousel, sliding set highlight, shared timer and fixed progress/navigation, but its content can exceed a normal phone viewport. New one-screen hierarchy and motion require design selection. Preserve the previous set-completion viewport fix and input/large-text accessibility fallback.

## Actual toolbar inventory

Keep Focus visible. Review menu designs must retain Shorten workout, Rest timer, Add exercise, Session details, Recovery check-in, Plate calculator, Discard, and Finish workout / Save changes as appropriate. Exercise navigation and required-set progress are separate working features. The actual toolbar is unchanged until selection.

## Safety and publication

All browser fixtures are synthetic in fresh profiles. Production uses gymbro-local, preview gymbro-preview-v1; worker/cache/writer-lock scopes remain separate. No schema migration, storage reset or icon replacement is needed. The branch preview composition must leave production 0.9 byte-identical. Existing private design-review Site identity and audience are retained for the review gallery. Native publication receipts and actual source-browser checks will be recorded separately; real iPhone/WebKit background audio and external music behavior require device verification.
