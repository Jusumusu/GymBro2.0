# Header blur investigation

Scope: the current Gym Bro 0.10 app on `feature/smart-progression-mobile-refinement`, before selection of new Focus/progression/button/recommendation concepts. Synthetic records only. The concept gallery is not evidence of the application's behavior.

## Finding

No persistent foreground blur defect was reproduced in Chromium. Page titles, exercise labels, logging fields, navigation labels and dialog titles remain unfiltered after entry animations settle. No header CSS was changed: removing the existing background processing would alter the approved Aero material without evidence of a defect.

The visible soft regions have distinct causes:

| Region | Actual cause | Foreground behavior |
| --- | --- | --- |
| Normal app top bar | Solid `var(--paper)` background in `src/design-system.css`; no backdrop filter | Text/icons have `filter:none`, full opacity and no settled transform |
| Exercise navigation, Gains navigation and floating bottom navigation | `src/liquid-glass.js` creates an inert `.liquid-surface` behind the controls; `src/liquid-glass.css` applies backdrop optics there | Surface at z-index 0; selection at 1; control content at 2; `pointer-events:none` on decoration |
| Content visible through glass | Approved 4px light / 5px dark background frost, plus bounded rim displacement on supported Chromium | Underlying page lettering can look soft through a pane; the pane's own labels remain sharp |
| Dialog sticky header | `backdrop-filter` processes what is behind `.dialog-head` | The title's `filter` remains `none`; `backdrop-filter` does not blur its foreground children |
| First moments of route entry | Existing 200 ms `main` fade from 0.5 opacity and translation from 4px in `src/style.css` | Transient subpixel positioning can look softer while moving; opacity returns to 1 and transform to none |

This distinguishes background processing from CSS `filter:blur()` on a text-bearing container. The latter was not observed. The brief does not justify disabling intentional glass or removing approved entry motion.

## Rendered inspection

`tests/browser-smart-consistency.mjs` serves a copied source/public snapshot, opens a fresh Chromium profile at `/preview/`, and creates a synthetic journal. It waits for actual entry-animation completion before evaluating settled foreground rendering.

The retained sweep covers light and dark at 320, 360, 375, 390, 414, 430, 768 and 1440px:

- Active workout, Gains and Settings at rest and at two scroll positions.
- Actual sticky workout navigation: its preview position stays at 48px while scrolling; the selected exercise is hit-testable.
- Existing Focus: the normal app header is hidden; current kg/repetitions/RIR and completion controls remain reachable.
- Native Create Plan and Training Block dialogs at 320×600, including their sticky title and actual internal scrolling in the longer Training Block dialog.
- Reduced Motion and Reduced Transparency: the selection stops animating and the background filter becomes `none`, while labels stay readable.

An exploratory 222-state sweep also included 1024px and eleven app routes. It found no horizontal page overflow, no foreground `filter` incidents and no runtime exceptions. Its early sampling occasionally caught unfinished entry animation; the retained test explicitly waits for settlement.

## Evidence and verification

Run:

```sh
node tests/browser-smart-consistency.mjs
```

**Executed result:** all nine check groups passed, covering 176 route/viewport layouts, 160 header/Focus states and eight dialog states; no runtime exceptions.

Retained measurements and check results: [results.json](../../artifacts/smart-progression/consistency/results.json).

Representative actual-app captures:

| State | Light | Dark |
| --- | --- | --- |
| Active workout at rest | [Capture](../../artifacts/smart-progression/consistency/light-workout-rest.png) | [Capture](../../artifacts/smart-progression/consistency/dark-workout-rest.png) |
| Sticky exercise bar while scrolled | [Capture](../../artifacts/smart-progression/consistency/light-workout-scroll.png) | [Capture](../../artifacts/smart-progression/consistency/dark-workout-scroll.png) |
| Gains | [Capture](../../artifacts/smart-progression/consistency/light-progress-rest.png) | [Capture](../../artifacts/smart-progression/consistency/dark-progress-rest.png) |
| Settings | [Capture](../../artifacts/smart-progression/consistency/light-settings-rest.png) | [Capture](../../artifacts/smart-progression/consistency/dark-settings-rest.png) |
| Focus | [Capture](../../artifacts/smart-progression/consistency/light-focus-rest.png) | [Capture](../../artifacts/smart-progression/consistency/dark-focus-rest.png) |
| Plan dialog at 320×600 | [Capture](../../artifacts/smart-progression/consistency/light-plan-dialog.png) | [Capture](../../artifacts/smart-progression/consistency/dark-plan-dialog.png) |

These are current-state captures, not a before/after repair claim. A confirmed defect and therefore a repair comparison were not obtained. The supplied screenshots contain synthetic data only.

## Limits

This is Chromium rendering and viewport/touch/keyboard/media emulation, not physical phone certification. Safari/WebKit, device-pixel-ratio rendering, real safe-area insets, GPU-specific compositing, installed-PWA display and physical keyboards remain unverified. A Chrome-on-iOS user-agent emulation would still use Chromium and is not claimed as Safari coverage. The production 8px sticky inset is visible in source; these measurements use the isolated preview's 48px inset.

If softness remains on a particular real device, reproduce it using the exact device, browser/build, theme, viewport scale and scroll state, then compare its foreground and background layers before changing the material.
