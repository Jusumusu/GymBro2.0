# Application consistency audit

Baseline audit target: the actual released Gym Bro 0.10 application before design selection. The user subsequently selected B/A/A/B; its 0.11 integration and new rendered checks are recorded separately in IMPLEMENTED.md and STATUS.md. All browser records and screenshots are synthetic; no existing user's storage was opened.

## Findings and disposition

| Class | Issue or observation | Cause / location | Action and verification |
| --- | --- | --- | --- |
| A — functional | A different plan with the same name could mark a scheduled workout complete | Legacy name-only matching in recurrence and one-time schedule completion | Shared stable-ID resolver; missing-ID imports need a unique full prescription snapshot. Regression cases cover duplicate names, deleted IDs, ordinary completion and preserved backups. No record rewriting |
| A — functional | No further defect confirmed in the audited navigation/edit/menu/dialog flows | Current workout state and existing shared control handlers | Actual-app regression coverage for Focus edits and optional RIR, route persistence, normal/Focus completion agreement, menu keyboard behavior and destructive-dialog cancellation |
| D — architecture | Arbitrary IDs can collide in legacy concatenated occurrence keys | One-time and recurring sources share a string key namespace | Detect ambiguous keys and skip automatic completion/link assignment. Source key migration and calendar deduplication require a separately planned compatibility change; not undertaken |
| B — minor visual | Reported top softness did not reproduce as settled foreground blur | Approved glass processes underlying content; existing route-entry motion briefly changes opacity/position | Kept approved appearance. Inspected computed ancestors, rendered captures, hit targets and sticky behavior; see [HEADER_BLUR.md](HEADER_BLUR.md) |
| B — minor visual | No horizontal page overflow reproduced in the tested screens | Responsive approved layouts; exercise navigation intentionally has an internal horizontal scroller | Tested eleven app screens and Focus at eight retained widths in both themes. Offscreen unselected exercise buttons inside their own scroller are not page overflow |
| B — minor visual | Gains navigation keeps all seven destinations visible at phone/tablet/desktop widths | Existing responsive grid and shared glass selection | Actual rendered navigation inventory and page bounds checked; no navigation restyle applied |
| C — aesthetic approval | Minimal Focus, Progression Map, button interaction style and daily-recommendation presentation | Requested new visual designs | Kept outside the actual app pending explicit selection; no audit finding is used to bypass that checkpoint |
| C — optional preference | Header profile shortcut is a 32px visual control | Existing approved `.header-profile` geometry | It exceeds the 24px WCAG 2.2 minimum target size but is below a preferred 44px touch area. No overlap or failed activation was reproduced. Enlarging its visual geometry is a separate refinement, not a confirmed regression |
| D — architecture deferred | Styling is spread over historical feature stylesheets | Existing ordered cascade, including material and viewport refinements | No conflicting active rule was shown to cause a current defect. A stylesheet consolidation would require its own scoped migration and visual regression baseline; not undertaken |

Other independent progression/recommendation, audio and approved-icon work is reported by its owning documents. This audit does not certify those features or treat new gallery prototypes as integrated application functionality.

## Actual browser coverage

The retained command is:

```sh
node tests/browser-smart-consistency.mjs
```

It uses the repository Chromium helper, a copied source/public application snapshot and a fresh synthetic profile. Evidence is in [artifacts/smart-progression/consistency](../../artifacts/smart-progression/consistency/), with machine-readable [results.json](../../artifacts/smart-progression/consistency/results.json).

Coverage:

- Workout, Programs, Gains, Weekly Review, Muscle Map, Settings, Coach, Body, History, Calendar and Goals at 320, 360, 375, 390, 414, 430, 768 and 1440px, light and dark.
- Existing Focus at all eight widths, including actual numeric-field and completion-button hit tests with 44px minimum heights.
- Active-workout/Gains/Settings foreground ancestors at rest and two scrolled positions; inert background surfaces, expected theme frost and actual sticky exercise-bar hit testing.
- Create Plan and Training Block dialog bounds, internal overflow and sticky title in both themes at 320×600.
- Actual current-set changes to 63.75kg / 9 repetitions / omitted RIR, completion, navigation through Settings and Gains, then normal-workout agreement.
- Menu End/Escape behavior and focus return; cancelled discard confirmation preserves the edited draft.
- Saved Settings theme reflected after reload.
- Actual Body graph keyboard inspection uses shared one-decimal display formatting, with exact source-weight preservation.
- Both themes with emulated Reduced Motion and Reduced Transparency.
- Exact preservation of sessions, plans, weights, measurements, photos and custom-exercise records; no browser runtime exceptions.

The earlier exploratory sweep covered 222 states including 1024px and found no page overflow or foreground filter incidents. It was diagnostic; retained captures use complete public assets and wait for route animation settlement.

## Test status and practical limits

All nine retained check groups passed: 176 route/viewport layouts, 160 header/Focus states and eight dialog states, with zero runtime exceptions. The final executed run completed successfully after correcting a test expectation to the existing `Discard this draft?` title; no application behavior changed for that correction.

This audit does not claim physical iOS/Android testing, Safari/WebKit coverage, VoiceOver/TalkBack, real mobile keyboards or safe-area measurements, Bluetooth audio, external music control, installed-PWA installation, or offline/update behavior. Those require the corresponding browser/build suites or physical devices. Full app architecture, every historical migration and every possible modal state were not exhaustively certified.

No app CSS, journal schema, exercise IDs or historical records were changed by this audit. The narrow shared plan-identity correction changes only how completion is inferred. No main merge is authorized.
