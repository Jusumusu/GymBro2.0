# Approved Menu A implementation

The November 28 selection in [approval.json](approval.json) authorizes the reviewed Simple Dropdown. The active session and Focus C share the same toolbar: a visible Focus toggle and a three-line Workout options button. The anchored panel uses Aero colors, compact labeled groups and 44 px action targets.

| Existing action | Retained handler |
| --- | --- |
| Shorten workout | `time-dialog` |
| Rest timer | `rest-settings` |
| Add exercise | `pick-exercise` |
| Session details | `session-details` |
| Recovery check-in | `recovery-dialog` |
| Plate calculator | `plates-dialog` |
| Discard workout | `discard` |
| Finish workout / Save changes | `finish` |

Focus also exposes `focus-skip` with the current exercise ID and `focus-exit` for the full workout. Exercise navigation and required-set progress remain outside the menu.

`src/workout-menu.js` exports `workoutToolbar(state, {focus, exerciseId})` and `createWorkoutMenu({root})`. The controller provides `sync()` for application renders and `stop()` for teardown. Application HTML links `src/workout-menu.css` directly. The existing action dispatcher returns dialog focus to the visible menu trigger.

Menu visibility never calls a journal writer, dispatches a set action, or rerenders the workout. A menu action closes synchronously in the capture phase before reaching the existing delegated handler. The action button and its identity attributes stay available to that handler. Pointer/touch outside, Close, Escape, focus departure and Tab dismiss the panel. Arrow keys, Home and End navigate menu items; Arrow Up/Down on the trigger opens the last/first item. Escape and Close return focus without scrolling. The panel follows the trigger and the visual viewport, scrolls vertically on short screens, and discards stale anchors on remount or route changes.

Verification commands:

```sh
node --test tests/workout-menu.test.mjs
node tests/browser-workout-menu.mjs
```

The browser suite copies the actual application source and assets into a fresh temporary candidate, uses a fresh Chromium profile and synthetic preview journal, and records its candidate digest. It verifies all eight existing handlers in both views, Focus skip/full-workout, saved-session Save changes, dialog focus return, capture-phase closure, route/remount cleanup and zero journal writes during menu interactions. It also verifies that an unsaved field keeps its exact DOM node and decimal value through opening and every dismissal path.

The layout matrix covers both themes, both views, and 320×568, 375×667, 390×844, 430×740, 390×320 and 1440×900 viewports. Every menu action retains a minimum 44 px target, horizontal overflow stays absent, and the final item remains reachable in the reduced-height viewport. Native Chromium keyboard, pointer and touch events exercise dismissal. Results and four rendered screenshots are generated in `artifacts/interactive-3d/menu-implementation/`.
