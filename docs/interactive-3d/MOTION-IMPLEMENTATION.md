# Approved Motion C integration

The selected Expressive, Restrained motion is integrated with the real Focus C surface. Horizontal touch follows the gallery's 0.6 tracking ratio, with resistance at exercise boundaries. A committed exercise uses a 360 ms directional settle and soft opacity handoff. The next set's existing blue selection moves continuously within the visible set queue. Normal workout rows retain their blue moving highlight.

Motion only observes state. Existing navigation and logging actions remain responsible for persistence. Each accepted swipe schedules one navigation; the gesture remains busy until that action completes. Repeated or reversed gestures during a pending IndexedDB save do not add writes. A completed gesture's direction survives the normal release of pointer capture. Real capture loss or pointer cancellation restores the existing exercise. Native touch's implicit capture transfer from a child heading is distinguished from loss of the owned Focus surface.

The stable Focus layout owns vertical sizing and scroll position. The motion module never scrolls the page and no longer adds a competing vertical Focus transform. Window or internal Focus scrolling, viewport resizing and preference changes cancel stale decorative coordinates. Reduced Motion keeps navigation and logging instant, without transforms or moving overlays. Inputs, focused fields, vertical pans, system-edge starts, exercise boundaries, dialogs and keyboard repeat retain their guards.

Filled outgoing effects remain cancellable after their animation has finished, so a delayed save cannot leave a retained card faded or translated. A rejected save unwinds the gesture; the app's storage error handling reports the error and leaves the next save usable.

## Validation

`node tests/browser-interactive-3d-motion.mjs` passed 13 grouped checks against an isolated 0.10.0 snapshot, unique Chromium profile, server port 5486 and debug port 9586. Evidence is in `artifacts/interactive-3d/motion/results.json`; `focus-set-complete.png` captures the real integrated Focus surface.

Coverage includes trusted native touch, direct 78 px finger / 46.8 px surface tracking, real pointer capture release and touch cancellation, reversal within one drag, rapid reverse navigation during an incoming settle, pending IndexedDB writes, a native vertical pan during a delayed save at 390 × 548 with enlarged text, actual transaction abortion and subsequent retry, continuous selection motion, final-set and superset handoffs, desktop arrows, Reduced Motion and exact offline data retention. Every case checks the final card is fully visible and has no remaining transform. RAF samples check contained motion, single exercise-animation ownership and stable page scroll; IndexedDB instrumentation checks write counts. The fixture retains all set IDs, loads, repetitions, RIR, workout notes, timer deadlines and the existing synthetic journal.

`node --test tests/workout-interactions.test.mjs` passed all 13 existing interaction/progress/timer lifecycle tests. Syntax and scoped whitespace checks passed.

These are Chromium browser tests. Physical iOS/WebKit, platform keyboard behavior and physical assistive technology remain unverified. No main merge is included.
