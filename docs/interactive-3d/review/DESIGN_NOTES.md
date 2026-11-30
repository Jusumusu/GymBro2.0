# Anatomy & Focus design studies

The user approved **Anatomy B · Focus C · Motion C · Menu A · Timer B** on November 28, 2026. These are now integrated in the actual development preview. See [the implemented selection](../implementation/) and [approval.json](../approval.json). The comparisons and recommendations below record the earlier review.

These prototypes use fictional data held only in page memory. They do not open IndexedDB, register the application worker, read a journal, or apply design selections. The review has its own narrow offline scope. Main stays on the approved 0.9 release; the separate application preview contains independent technical fixes.

## Recommended combination

**Anatomy B · Focus B · Motion B · Menu A · Timer C**

- **Anatomy B — Premium Athletic:** the approved Aero palette, a refined anatomical silhouette and a clear distinction between neutral, primary, secondary and supporting regions. Detailed A emphasizes anatomical detail in neutral stone; Sculpted C prioritizes simpler surfaces. All three use calm, non-flesh materials with distinct muscle boundaries. The alternatives share licensed three-dimensional anatomy, with distinct layer and material presentations. All three use real meshes and camera rotation. Model provenance, mapping and limitations are documented in `../MODEL_LICENSE.md` and the renderer notes.
- **Focus B — Immersive Set Focus:** one large set at a time, readable previous performance and comfortable weight/rep fields. Compact A shows all three sets together; Balanced C separates current logging, the set queue and the timer.
- **Motion B — Balanced & Fluid:** the page follows the finger directly before a restrained 270 ms settling transition. Minimal A settles in 140 ms; expressive C uses 360 ms and a softer opacity handoff. The active blue set treatment moves within a stable exercise stage. Reduced Motion removes animated movement.
- **Menu A — Simple Dropdown:** the smallest interruption and the clearest relationship to the hamburger. Bottom Sheet B trades more screen coverage for thumb reach; Utility Panel C emphasizes grouped tools.
- **Timer C — Integrated Focus Alert:** a large Dismiss Alert action occupies the existing timer region. Inline A expands the rest strip; Floating B reserves space above the bottom of the workout.

Each area can be selected independently. The shortlist is temporary, and selection must be sent in the conversation before application integration.

## Actual toolbar inventory

The current `activeView()` toolbar contains Focus Mode plus these eight secondary actions:

| Action | Existing handler |
| --- | --- |
| Shorten workout | `time-dialog` |
| Rest timer | `rest-settings` |
| Add exercise | `pick-exercise` |
| Session details | `session-details` |
| Recovery check-in | `recovery-dialog` |
| Plate calculator | `plates-dialog` |
| Discard workout | `discard` |
| Finish workout / Save changes | `finish` |

The concepts keep Focus visible and move all eight actions into the hamburger. Focus also retains Skip exercise and View full workout / Exit focus. The gallery's demo dialogs reproduce each action's purpose with synthetic data; they are not substitute implementations of the actual controllers. The existing exercise jump navigation and required-work indicators are retained in the application until an approved integration.

## Interactive states

Focus prototypes support exercise swipes, Previous/Next, weight/repetition/RIR entry, completing sets, set selection, a rest strip, menu actions and a simulated numeric keyboard. Completing the last set advances to the next exercise inside the phone, without scrolling the document. Individual concept state is kept across area/theme rerenders in memory.

Normal, Resting, Set Complete, Rest Ends and Keyboard controls make the same states repeatable for comparison. Phone heights of 568, 740 and 844 px expose compact layouts. At 568 px, A condenses the comparison rows into current-set entry plus named set buttons; B places optional RIR beside the primary numeric fields; C condenses its secondary set queue. Rest completion reclaims secondary context space before expanding the dismissal action. Large Text deliberately allows the contained workout area to scroll rather than clipping controls. Keyboard mode also permits contained scrolling and keeps logging controls reachable; actual iPhone keyboard and browser chrome behavior requires physical-device verification after the approved design is integrated.

All menus close with outside touch or Escape. Keyboard focus is trapped while a menu/dialog is open and returns to the hamburger when closed. Every former action remains named and reachable. The prototype uses semantic labels and minimum comfortable targets; smaller camera shortcuts are supplemented by accessible keyboard and named-muscle controls.

## Anatomy and contribution examples

Squat, bench press, row, shrug and Romanian-deadlift examples use the application's shared contribution engine, with three fictional completed working sets. Known examples may restrict the illustrative highlighted regions, such as anterior shoulders for bench press or trapezius for shrugs. These examples do not create head-specific training records. Finer anatomical regions map to the existing fourteen canonical groups. Trapezius subdivisions share Back history; they are not independently recorded training totals. The conventional squat metadata does not currently classify hamstring training, so the squat example does not fabricate it. RDL demonstrates direct hamstring involvement.

Primary, secondary and supporting weights are coaching estimates, not physiological activation or growth percentages. A cyan contour marks selection separately from the blue contribution fills; selecting a muscle changes neither its training role nor the recorded counts. Front, back, side and three-quarter shortcuts are camera positions on the same real geometry.

## Boundaries and verification

The supplied image is an appearance reference; no proprietary model is extracted from it. The bundled anatomical asset is an attributed CC BY-SA 4.0 adaptation of Z-Anatomy / BodyParts3D. Its provenance, modifications, license and anatomical limits are recorded separately. These are educational training visualizations, not clinical anatomical measurements.

The review uses local fonts/assets and no paid services or CDN runtime. Actual executed browser checks and captures are recorded under `artifacts/interactive-3d/review/`. Chromium viewport/touch emulation is distinct from physical iPhone/WebKit/Android validation. Browser-only audio does not establish cross-app music ducking.

`node tests/browser-interactive-3d-gallery.mjs` passed twelve browser checks, including 384 viewport/theme/height/state cases covering 1,152 rendered phone states. The cases include 320–430 px phone widths, 768 and 1440 px browser widths, all three phone heights, and normal/expired states. Twenty actual captures show all five light/dark comparisons, 568 px Focus states and the final anatomy selection contours. A fresh anatomy-only run after the final selection material change confirmed all six concept/theme combinations preserve contribution fills and counts. No uncaught browser errors occurred. The gallery stores no shortlist or workout data in local storage.
