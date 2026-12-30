# Approved Focus B — Performance Minimal

The user selected **Focus B** on December 11, 2026. This integrates that actual concept into the existing Focus screen on `feature/smart-progression-mobile-refinement`, using the real journal, editor, navigation, timer and menu. It introduces no new draft schema or timer player.

## Presentation and controls

The current exercise leads the screen. A single quiet card contains set position/type, large weight/repetition/optional-RIR inputs, completion and the real last-session comparison. A concise vertical list keeps every set available, including warm-ups, dropped/skipped work and failure sets. The top exercise bar and duplicate Focus toggle no longer compete for space. Previous/next gestures and buttons remain; the bottom exercise-count button opens an exact-identity chooser for any exercise. The existing workout menu still provides exit, finish, add, shorten, session details and training tools.

Feedback, notes, supersets, block targets, shortened-session recovery and required-work completion remain available. Larger text and shorter visual viewports use the existing bounded content scroller; the timer and bottom navigation remain outside it. The shared floating completion alert is retained.

The UI keeps the same field IDs/action handlers and in-place `refreshFocusPanel` behavior. Current numeric input nodes survive ordinary saves/timer changes. Load precision, blank RIR, distinct set types, original exercise/session IDs, saved plans and historical records remain unchanged. Choosing an exercise uses the existing selection transaction and restores keyboard focus to the bottom chooser. Plan/history data is never copied between variations by Focus.

## Confirmed compatibility correction

The normal workout's historical `scroll-margin-top/bottom: 110px` also applied inside Focus's small content scroller. At a 320×360 viewport with 125% root text and a running timer, `scrollIntoView` could leave an input behind the timer area. Focus B now scopes an 8px block scroll margin to its own numeric fields. This preserves the normal workout header clearance while allowing a field to be revealed correctly inside Focus.

## Executed checks

- `node --test tests/smart-focus.test.mjs`: **5 passed**. Pure/frozen journal rendering; exact values, optional RIR and set types; completed-set uncheck semantics; escaped identity-based chooser; selection transaction preservation and rejection of a removed exercise.
- `node --test tests/smart-focus.test.mjs tests/advanced-training.test.mjs tests/workout-interactions.test.mjs`: **33 passed** with zero failures.
- `node tests/browser-smart-focus-b.mjs`: **7 groups passed** against the full current source app, zero runtime exceptions. **48 layouts** cover eight widths (320–1440px), three heights (568/740/844px) and both themes, with reachable 44px controls, no horizontal overflow and no page scroll. Actual edit/autosave preserves 63.75kg and blank RIR; completion/rest pause/resume agree with the shared app. Picker, previous/next, menu exit and full-workout agreement pass. Large text and a 360px keyboard-height simulation retain field/action access. Real warm-up/drop/failure/superset behavior and native deadline expiry preserve every set and the editor node.

Evidence is in `artifacts/smart-progression/focus-applied/`: light/dark actual captures and `results.json`. The retained browser test normally loads the current integrated app. Its optional `GYMBRO_FOCUS_BASELINE=1` mode was used only during development before the other integration modules existed; the final retained receipt has `baselineShell: false`.

The older `browser-interactive-focus-applied.mjs` is historical coverage for the superseded 0.10 Focus C layout, including its different all-core-items-on-screen assumptions. The new B suite checks the selected B surface and reachable bounded scrolling without weakening state or timer guarantees. Physical devices, WebKit, real mobile keyboards and assistive technologies are not certified. The user subsequently authorized the 0.11 main release on December 30, 2026; see RELEASE.md.
