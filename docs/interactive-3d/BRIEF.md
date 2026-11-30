# GYM BRO — INTERACTIVE 3D MUSCLE MAP, FOCUS MODE REFINEMENT & WORKOUT EXPERIENCE UPDATE

## YOUR ROLE

Act as a coordinated team of senior professionals:

- Principal Frontend Engineer
- Senior Mobile UI/UX Designer
- 3D Graphics and WebGL Engineer
- Anatomical Modeling Specialist
- Exercise Science Specialist
- Motion and Interaction Designer
- PWA and Mobile Audio Specialist
- Data Visualization Engineer
- Performance Optimization Engineer
- Quality Assurance Engineer

Your mission is to implement the next major refinement of the existing **Gym Bro** fitness application.

This update includes nine specific improvements:

1. Replace the current front/back muscle map with a genuinely interactive, rotatable 3D anatomical human model, based on my supplied visual reference.
2. Remove the duplicate Weekly Review content from the Gains Dashboard.
3. Standardize displayed graph values to a maximum of one decimal place.
4. Introduce smooth, professional animations in Focus Mode.
5. Repair the rest timer sound, investigate background music ducking or pausing, and enlarge the alert dismissal button when rest ends.
6. Redesign Focus Mode to fit within a single mobile screen without requiring vertical scrolling during normal use.
7. Simplify the top active-workout controls by keeping Focus Mode visible and moving secondary options into a hamburger menu.
8. Correct the "Where the Work Went" muscle analysis so it includes appropriately weighted secondary muscle involvement.
9. Make graph tooltips dismiss automatically when the user touches anywhere outside the graph.

This is a focused user-experience and functional-quality update.

Preserve all existing functionality, user information, workout history, preferences, and stable application architecture.

Do not introduce unrelated features or paid services.

---

# PART 1 — DEVELOPMENT SAFETY AND GIT WORKFLOW

Before making any changes:

1. Inspect the current repository and Git status.
2. Identify the latest stable version and relevant unmerged branches.
3. Review the existing muscle map, Focus Mode, timer, exercise metadata, Gains Dashboard, and graph components.
4. Determine which previously reported issues are already resolved.
5. Identify dependencies and potential regressions.

Create a separate development branch named:

`feature/interactive-3d-muscle-map-focus-refinement`

If the branch already exists, inspect its contents and avoid overwriting unrelated work.

Requirements:

- Work exclusively on this branch.
- Do not modify or merge into `main`.
- Make incremental commits.
- Preserve rollback capability.
- Use free existing infrastructure wherever possible.
- Do not introduce paid hosting or services without approval.

When ready, push the branch and create a pull request targeting `main`, if permitted.

Provide a verified, working browser preview that can be tested on a phone.

Keep preview storage and service worker scope isolated from production.

**Do not merge into main until I explicitly approve the update.**

---

# PART 2 — MANDATORY VISUAL DESIGN APPROVAL

## Permanent Requirement

Before implementing any meaningful aesthetic change, present several distinct visual alternatives and allow me to choose.

This is particularly important for:

- The new 3D muscle map
- The overall anatomy model and muscle highlighting style
- The one-screen Focus Mode layout
- Focus Mode transitions
- The new top workout menu
- The enlarged rest timer completion interface

For each major design area:

1. Develop at least three meaningful alternatives.
2. Present actual visual examples.
3. Use interactive prototypes wherever interaction is central to the feature.
4. Demonstrate light and dark modes where relevant.
5. Explain the differences and tradeoffs.
6. Recommend the strongest option.
7. Wait for my selection before final visual implementation.

I should be able to combine concepts or request revisions.

Do not present nearly identical alternatives with only minor color differences.

Group related designs into a coherent review package.

Technical fixes, data modeling, tests, and isolated prototypes may proceed independently.

**Do not finalize unapproved aesthetic changes.**

---

# PART 3 — COMPLETELY INTERACTIVE 3D MUSCLE MAP

## Primary Objective

I want to replace the current 2D front/back muscle map with a fully interactive 3D anatomical human model.

I have supplied a reference image showing the general anatomical appearance I want.

Use this image as the primary visual reference for the model's style and anatomical detail.

The reference illustrates:

- A full-body human figure
- Realistic human proportions
- Visible individual muscle groups
- Clearly defined anatomical muscle boundaries
- Anatomical surface detail
- Recognizable muscular structure

I want this level of anatomical clarity, but implemented as an actual interactive 3D model.

**Do not create a static image, rotating card, fake 3D effect, or a collection of front/back illustrations.**

The result must be genuine 3D geometry that can be viewed from multiple angles.

## 1. Real Interactive Rotation

Users should be able to manipulate the anatomical figure naturally.

On mobile:

- Drag one finger to rotate the model.
- Rotate horizontally through a complete 360 degrees.
- Change the vertical viewing angle.
- Pinch to zoom in and out.
- Tap a muscle to select it.
- Reset the camera to a useful default position.

On desktop:

- Click and drag to rotate.
- Scroll to zoom.
- Click muscles to select.
- Provide accessible controls where practical.

Rotation should feel smooth, stable, and responsive.

Use subtle inertia or damping where appropriate.

Avoid exaggerated spinning.

Prevent uncomfortable camera inversions and clipping.

## 2. Investigate Suitable Rendering Technology

Evaluate technologies such as:

- Three.js
- React Three Fiber, if compatible with the existing application
- Babylon.js
- Other appropriate lightweight browser-based 3D solutions

Select the most appropriate technology based on:

- Existing architecture
- Mobile performance
- Asset size
- Maintainability
- Touch interaction
- Geometry selection
- Rendering quality
- Offline compatibility

Do not introduce a large framework unnecessarily.

The chosen approach must support real 3D meshes and accurate independent muscle highlighting.

## 3. High-Quality Anatomical Model

The figure should have professionally proportioned anatomy.

Prioritize:

- Natural head and neck proportions
- Accurate shoulder width
- Anatomically credible chest and torso
- Correct upper-arm and forearm shapes
- Natural waist and pelvis
- Proper gluteal anatomy
- Realistic thighs and knees
- Correct lower-leg proportions
- Balanced full-body silhouette

Avoid exaggerated bodybuilding proportions or cartoonish anatomy.

The model should resemble the supplied reference in anatomical detail and clarity, while using original or appropriately licensed model assets.

Do not copy proprietary anatomical models without permission.

## 4. Individual Muscle Geometry

Muscle regions must correspond to their actual positions on the 3D body.

Relevant regions should include:

### Upper Body

- Pectoralis major
- Anterior deltoids
- Lateral deltoids
- Posterior deltoids
- Biceps
- Triceps
- Brachialis where appropriate
- Forearm muscle groups
- Trapezius
- Latissimus dorsi
- Other relevant upper-back regions

### Torso and Core

- Rectus abdominis
- External obliques
- Relevant core regions
- Erector spinae or lower-back regions

### Lower Body

- Gluteus maximus
- Gluteus medius where relevant
- Quadriceps
- Hamstrings
- Adductors
- Hip abductors where appropriate
- Gastrocnemius
- Soleus

Use anatomical classifications compatible with Gym Bro's actual exercise and muscle database.

Do not invent arbitrary muscle group mappings merely to match the 3D geometry.

## 5. Real Muscle Highlighting

This is essential.

The muscle map must continue displaying which muscles were trained, but the highlighting should now appear directly on the appropriate muscles of the 3D model.

For example:

**Bench Press**
- Chest prominently highlighted
- Relevant anterior deltoid involvement
- Relevant triceps involvement

**Squats**
- Quadriceps highlighted
- Glutes highlighted
- Any supported hamstring or stabilizing involvement shown at an appropriately lower level

**Rows**
- Appropriate back musculature highlighted
- Relevant biceps and upper-back contributions shown

**Shrugs**
- Trapezius highlighted

Highlights should follow the contours of the actual muscle geometry.

Do not use floating colored circles, approximate overlays, or inaccurate regions detached from the figure.

## 6. Primary and Secondary Muscle Distinction

Use a meaningful visual hierarchy.

For example:

- Stronger highlight: primary muscle
- Softer highlight: secondary muscle
- Subtle indication: smaller supporting contribution
- Neutral: no recorded contribution

Do not imply that every highlighted muscle received an equal training stimulus.

Do not present visual contribution intensities as exact physiological measurements.

Use evidence-informed relative classifications.

If appropriate, allow users to choose between:

- All trained muscles
- Primary muscles only
- Individual muscle selection

Keep the controls minimal and intuitive.

## 7. Accurate Muscle Selection

Users should be able to tap individual muscle groups.

On selection:

- Highlight the correct anatomical area.
- Display the muscle name.
- Show relevant training information where already supported.
- Preserve existing muscle-specific analysis functionality.

The selection system must distinguish between tapping and dragging.

A finger movement intended to rotate the model should not accidentally select a muscle.

Use appropriate gesture thresholds or raycasting/picking logic.

## 8. Replace Front/Back Switching

Once the new 3D model is functional, remove the old front/back switching controls from the primary muscle map experience.

Users should simply rotate the model to view:

- Front
- Back
- Left side
- Right side
- Three-quarter angles
- Other useful perspectives

Optional quick-view shortcuts may remain if they improve usability, but they must not replace actual free rotation.

## 9. Model Asset Structure

Prefer a lightweight, optimized 3D asset format such as glTF/GLB where appropriate.

Investigate:

- Separate muscle meshes
- Semantic mesh names
- Material groups
- Reliable muscle-region identifiers
- Texture and material mapping
- Mesh selection
- Highlight overlays or material changes

A single decorative model mesh without individually addressable muscle regions is insufficient.

The rendering architecture must support independently highlighting the correct muscles.

## 10. Asset Licensing

Use original, public-domain, or appropriately licensed anatomical models.

Document:

- Model source
- License
- Required attribution
- Any modifications
- Redistribution permissions

The user-supplied screenshot is an appearance reference, not proof that the depicted asset is licensed for reuse.

Do not incorporate copyrighted anatomical assets without appropriate rights.

## 11. Mobile Performance

This is critical.

Gym Bro is primarily a mobile application.

Optimize:

- Polygon count
- Mesh complexity
- Texture resolution
- Draw calls
- Material complexity
- Lighting
- Renderer memory
- Asset loading
- Touch responsiveness
- Animation frame rate

Use efficient asset compression where appropriate.

Do not require an internet connection to reload external 3D assets during an offline workout, provided the necessary assets have already been cached.

Avoid rendering continuously at full speed when the model is stationary if demand-based rendering is appropriate.

Pause or reduce rendering when the model is not visible.

Clean up GPU resources and event listeners correctly.

## 12. Fallback Behavior

If WebGL or required rendering capabilities are unavailable:

- Do not crash the application.
- Display a clear fallback.
- Preserve access to muscle training information.
- Consider retaining the existing 2D map as a fallback until a better alternative is available.

Do not remove working functionality merely because a device cannot render the new model.

## 13. Three 3D Design Concepts

Before implementing the final model, present at least three interactive approaches.

### Concept A — Realistic Medical Anatomy

A detailed anatomical human model with accurately defined muscle structures and realistic proportions.

Closest to the supplied reference.

### Concept B — Premium Athletic Anatomy

A slightly cleaner, more polished anatomical figure, retaining correct proportions and muscle boundaries while using a refined modern fitness-app appearance.

### Concept C — Minimal Sculpted Anatomy

A sleek, high-quality anatomical model with subtle depth, clean individual muscles, restrained shading, and highly readable highlights.

These approaches should differ meaningfully in geometry presentation, rendering, materials, and interaction styling.

All three must demonstrate genuine 3D rotation.

## 14. Design Preview Requirements

For each concept, provide:

- A working rotatable prototype
- Front view
- Back view
- Side view
- Three-quarter view
- Highlighted quadriceps and glutes
- Highlighted chest and triceps
- Highlighted back and traps
- Light-mode appearance
- Dark-mode appearance

Place the model within a representative Gym Bro screen.

Provide a browser-accessible design gallery where technically possible.

**Wait for my selection before integrating the final 3D design into the main application.**

## 15. Acceptance Tests

Verify:

- Real 360-degree rotation
- Vertical camera control
- Pinch zoom
- Touch muscle selection
- Rotation does not accidentally select muscles
- Correct primary and secondary highlighting
- Trapezius representation
- Glute and hamstring mapping
- Anatomical region alignment
- Front/back/side visibility
- Smooth mobile performance
- Accurate touch selection
- Theme compatibility
- Offline behavior
- Resource cleanup
- No workout history regressions

---

# PART 4 — REMOVE DUPLICATE WEEKLY REVIEW FROM GAINS DASHBOARD

## Current Problem

The Weekly Review currently appears both:

- In the Gains Dashboard
- In its dedicated Weekly Review location

I do not want the full Weekly Review duplicated on the Gains page.

## Required Change

Remove the Weekly Review section from the Gains Dashboard.

Keep the Weekly Review in its dedicated location.

Do not remove:

- Weekly Review functionality
- Historical reviews
- Goal-based feedback
- Stored review data
- Related calculations
- Gains Dashboard statistics
- Existing strength graphs
- Other useful Gains analytics

Do not delete shared components if the dedicated Weekly Review still depends on them.

If Weekly Review logic and Gains Dashboard components share code, separate their presentation without duplicating business logic.

## Testing

Verify:

- Weekly Review no longer appears on the Gains Dashboard.
- It remains accessible in the designated location.
- Its data is preserved.
- Historical reviews remain available.
- Gains Dashboard charts and statistics continue working.
- No empty gaps remain where the duplicate component was removed.

---

# PART 5 — GRAPH NUMBER FORMATTING

## Current Problem

Some graph values display too many decimal places.

This makes the charts unnecessarily cluttered.

## Required Behavior

Across all existing graphs, display **no more than one digit after the decimal point**.

Examples:

- `75.324` becomes `75.3`
- `80.00` becomes `80`
- `12.69` becomes `12.7`
- `100.999` becomes `101`
- `42.0` becomes `42`

This rule applies to:

- Graph tooltips
- Vertical axes
- Point labels
- Chart legends
- Strength Over Time
- Weight progression
- Training volume
- Body measurements
- Other relevant graph values

Use consistent locale-aware formatting.

Respect metric and imperial unit settings.

## Important Technical Requirement

Do not round or truncate the actual stored data.

This is a display-formatting requirement.

Keep full numerical precision for:

- Calculations
- Historical records
- Statistical analysis
- Progression logic
- Data export

Use a shared number-formatting utility where practical.

Ensure small values and negative zero are handled sensibly.

Do not unnecessarily force `.0` after whole numbers.

## Testing

Verify all applicable graphs in light and dark modes.

Ensure axis labels remain legible and no layout shifts occur because of formatted values.

---

# PART 6 — FOCUS MODE SCROLL AND TRANSITION ANIMATIONS

## Primary Objective

Improve how Focus Mode transitions between exercises and sets.

The experience should feel smooth, natural, and professionally animated.

This must be compatible with the existing swipe navigation.

## 1. Exercise Swipe Animation

When swiping between exercises:

- Animate the current exercise horizontally out of view.
- Bring the next or previous exercise into view.
- Preserve the direction of the swipe.
- Use restrained easing.
- Avoid excessive bounce or overshoot.

The transition should follow the user's gesture naturally.

Do not make the application feel like it is loading an entirely new page.

## 2. Active-Set Transition

When a set is completed:

- Apply the completed-set styling.
- Move the active highlight smoothly to the next appropriate set.
- Maintain continuity between visual states.
- Avoid abrupt movement or flicker.

Preserve the existing accepted blue active-state treatment unless a different visual design is explicitly approved.

## 3. Exercise Completion

When the final set of an exercise is completed:

- Confirm the completed state.
- Transition smoothly to the next exercise.
- Avoid sudden jumps.
- Avoid competing scroll commands.
- Preserve the logged data.

Do not reintroduce the previously reported screen-spasm problem.

## 4. No Unnecessary Page Scrolling

Focus Mode should not suddenly scroll the entire document during exercise transitions.

Use contained animations within a stable layout.

Do not rely on automatic scrolling that moves the page unexpectedly.

## 5. Motion Performance

Prefer appropriate transform and opacity animations.

Avoid repeated expensive layout calculations.

Handle rapid interactions gracefully.

Respect reduced-motion preferences.

## 6. Design Approval

If the resulting motion treatment differs meaningfully from the existing app, present three interactive animation prototypes.

Allow me to choose between:

- Minimal
- Balanced and fluid
- More expressive but still restrained

Wait for approval before finalizing a new motion language.

---

# PART 7 — REST TIMER AUDIO, MUSIC INTERRUPTION & COMPLETION CONTROLS

## Current Problems

The rest timer sound does not work reliably.

When rest finishes, I want a clearly audible alert.

Ideally, Gym Bro should temporarily lower the volume of background music or pause it so the alert can be heard.

Additionally, when the rest timer reaches zero, the Stop button should become much larger and easier to press.

## 1. Fix the Rest Timer Sound

Investigate:

- Audio playback initialization
- Mobile browser autoplay restrictions
- Web Audio API usage
- HTML audio playback
- Audio context suspension
- User gesture requirements
- Focus Mode interactions
- Silent or muted settings
- Background and foreground behavior
- PWA audio lifecycle

Identify the actual cause of the missing sound.

Do not simply replace the audio file and assume the problem is fixed.

## 2. Reliable Countdown and Completion Audio

Preserve the previously requested final five-second countdown.

When sound is enabled and supported:

- Play a brief cue at five seconds.
- Continue through four, three, two, and one.
- Play a distinct completion signal at zero.

Ensure sound is:

- Audible
- Consistent
- Not excessively loud
- Not duplicated
- Canceled when the timer is skipped
- Correctly handled during pause and resume

Initialize audio through an appropriate user interaction when the platform requires it.

## 3. Background Music Interruption

Investigate whether the browser and operating system allow Gym Bro to temporarily interrupt other audio.

Desired behavior:

1. User is listening to music.
2. Rest timer approaches completion.
3. Gym Bro's countdown becomes clearly audible.
4. Background music is temporarily lowered or paused where supported.
5. Normal music playback resumes according to platform behavior after the alert.

Investigate supported browser audio-session behavior, including the experimental Audio Session API where available.

Use feature detection and verify actual platform behavior.

Do not assume that a PWA can directly control Spotify, Apple Music, YouTube Music, or other independent applications.

Do not implement unauthorized integrations or request unrelated account permissions.

Do not claim ducking or pausing is supported unless it has been verified.

If the browser supports an appropriate audio-session type for temporary exclusive audio, evaluate it carefully.

Avoid unnecessarily interrupting music for the entire rest period.

If the platform automatically pauses external audio, investigate whether resumption behaves appropriately.

Do not invent a method for forcing another app to restart playback.

## 4. Graceful Fallback

Where background music ducking is unsupported:

- Play a clear in-app alert when permitted.
- Provide an optional vibration cue where supported.
- Display an obvious visual completion state.
- Explain any relevant platform limitations accurately.

Do not make the timer dependent on music interruption working.

## 5. Larger Stop / Dismiss Control

When the timer reaches zero, make the button used to stop or dismiss the completed alert substantially more prominent.

Requirements:

- Large comfortable touch target
- Clear label
- Strong visual hierarchy
- Easy to reach on mobile
- No obstruction of important workout controls
- Immediate response

Consider labels such as:

**Dismiss Alert**

or

**Stop Timer**

Choose the label that accurately represents the action.

The control should stop any ongoing timer alert immediately.

Do not let it accidentally complete a set or exit the workout.

## 6. Visual Design Options

Present three approaches to the expired-timer state:

### Concept A — Prominent Inline Alert

Expand the existing timer area and show a large dismissal button.

### Concept B — Compact Floating Alert

Show a clear floating completion panel with a large action button.

### Concept C — Integrated Focus Mode Alert

Adapt the existing Focus Mode timer area into a prominent completion state without introducing an additional floating overlay.

Recommend the most intuitive design.

Wait for approval before finalizing the visual treatment.

## 7. Timer State Integrity

Ensure there is one authoritative rest timer.

Prevent:

- Duplicate audio cues
- Duplicate timer instances
- Negative countdowns
- Alerts continuing after dismissal
- Timer resets when switching exercises
- An alert playing repeatedly after returning from background
- Unnecessary rest after the final set of the entire workout

## 8. Testing

Test:

- Timer start
- Countdown audio
- Final completion alert
- Audio permissions
- Manual dismissal
- Pause/resume
- Skip
- Focus Mode
- Normal Workout Mode
- Phone backgrounding
- Returning to the app
- Music playing from another app
- Device vibration where supported
- Last set of the workout
- Muted sound preferences

Clearly identify which device and browser environments were actually tested.

---

# PART 8 — ONE-SCREEN FOCUS MODE

## Primary Objective

I want Focus Mode to fit on a single mobile screen without requiring vertical scrolling during normal workout use.

It should feel like a focused, dedicated workout interface rather than a long page.

## 1. Single-Viewport Layout

Design Focus Mode around the available mobile viewport.

The primary view should display:

- Current exercise name
- Exercise position
- Current set
- Weight and repetition logging
- RIR where enabled
- Previous performance
- Set completion action
- Rest timer when active
- Essential navigation and workout controls

All essential actions should be visible without scrolling during normal use.

## 2. Responsive Allocation

Use available screen space intelligently.

Consider:

- Compact headers
- Efficient set layout
- Flexible card sizing
- Collapsible secondary information
- Clear visual hierarchy
- Reduced unnecessary margins
- Responsive typography
- Safe-area padding

Do not simply shrink every component until it becomes difficult to use.

Maintain comfortable touch targets.

## 3. No Main-Page Vertical Scrolling

The standard Focus Mode workout surface should not scroll vertically.

Exercise navigation should use the existing horizontal swipe interaction.

Set transitions should occur within the available layout.

The content should remain visually stable.

## 4. Secondary Information

Information not essential to immediate workout logging may be accessible through:

- A compact details panel
- An optional overlay
- A collapsible information section
- Another accessible secondary interaction

The primary Focus Mode screen should remain uncluttered.

Avoid hiding important functionality completely.

## 5. Mobile Keyboard

Account for the virtual keyboard.

When entering weight or repetitions:

- Keep the active input visible.
- Avoid sudden layout jumps.
- Keep save/complete actions reachable.
- Do not obscure important controls.

If the keyboard temporarily reduces available viewport space, handle it gracefully.

Do not clip information or make controls unusable simply to enforce a no-scroll rule.

For accessibility situations such as large text sizes or extremely small screens, allow an accessible fallback rather than hiding essential controls.

## 6. Focus Mode Design Concepts

Present three complete mobile layouts.

### Concept A — Compact Performance

Efficient logging layout with clear exercise details and an integrated timer.

### Concept B — Immersive Set Focus

Current set prominently displayed, previous performance condensed, and other controls minimized.

### Concept C — Balanced Training Panel

A clean single-screen arrangement with current set, exercise progress, timer, and navigation distributed into well-defined regions.

Show each concept on realistic phone viewport dimensions.

Demonstrate:

- Normal workout state
- Active rest timer
- Completed set
- Exercise transition
- Keyboard open

Wait for my approval before final visual implementation.

## 7. Acceptance Tests

Verify:

- Primary Focus Mode fits one screen on common mobile devices.
- No normal-use vertical scrolling is needed.
- All essential controls are accessible.
- Horizontal exercise navigation works.
- Set logging remains easy.
- Rest timer stays visible.
- No overlapping elements.
- No clipping.
- No unexpected viewport jumps.
- Large text and keyboard behavior remain usable.
- Light and dark modes remain consistent.

---

# PART 9 — SIMPLIFY TOP WORKOUT CONTROLS

## Current Problem

The top section of the active workout currently contains a scrollable collection of options.

I do not like this arrangement.

It feels cluttered and less professional than it should.

## Required Change

At the top of the active workout, keep:

- A clearly visible **Focus Mode** control
- A compact three-line **hamburger menu** containing the remaining workout options

Do not keep a horizontally scrolling options toolbar in this area.

## 1. Main Toolbar

The visible toolbar should be clean and minimal.

Focus Mode should remain easy to discover.

The hamburger menu should open the remaining workout options.

## 2. Preserve Existing Actions

Inspect the current toolbar and identify every available function.

Move all relevant secondary actions into the menu.

Examples may include:

- Workout editing
- Exercise changes
- Workout overview
- Additional workout controls
- Other existing actions

Use the actual repository to determine which controls exist.

Do not remove existing functionality.

Do not create duplicate actions unnecessarily.

## 3. Menu Behavior

The hamburger menu should:

- Open immediately.
- Display clearly labeled actions.
- Use comfortable touch targets.
- Have consistent spacing.
- Remain within the screen.
- Support closing by tapping outside.
- Support keyboard and accessibility behavior.
- Avoid obstructing workout logging unexpectedly.

If the menu is longer than the screen, allow its contents to scroll appropriately.

This menu is separate from the one-screen Focus Mode requirement.

## 4. Visual Concepts

Present three approaches:

### Concept A — Simple Dropdown

A compact dropdown menu anchored to the hamburger icon.

### Concept B — Bottom Action Sheet

A clean bottom sheet with grouped workout actions.

### Concept C — Floating Utility Panel

A small, refined overlay that displays secondary controls with clear organization.

Recommend the simplest, most professional solution.

Wait for my selection before implementation.

## 5. Preserve Other Workout Navigation

The user is referring specifically to the scrollable options toolbar near Focus Mode.

Do not automatically remove unrelated progress indicators, exercise navigation, or working workout features.

If any control's location is ambiguous, inspect the existing interface and determine its purpose before changing it.

## 6. Testing

Verify:

- Focus Mode remains visible.
- Hamburger menu opens correctly.
- Every former toolbar action is still accessible.
- Controls work.
- No duplicate options remain.
- No unwanted horizontal scrolling remains in this toolbar.
- Mobile layout is clean.
- Menu closes correctly.
- Workout state is preserved.

---

# PART 10 — "WHERE THE WORK WENT" MUST INCLUDE SECONDARY MUSCLES

## Current Problem

The "Where the Work Went" panel sometimes ignores muscles that received meaningful secondary involvement.

For example, when I perform squats, the panel may show quadriceps but fail to display glutes or hamstrings.

I want the panel to reflect all relevant muscle contributions, not only the primary muscle group.

## 1. Audit the Muscle Contribution Engine

Inspect:

- Exercise metadata
- Primary muscle mappings
- Secondary muscle mappings
- Muscle contribution weights
- Workout volume aggregation
- Muscle group identifiers
- Filtering thresholds
- Display rounding
- Chart data
- Muscle map synchronization

Determine why secondary muscles are missing.

Possible causes may include:

- Missing exercise metadata
- Incorrect contribution weights
- Secondary muscles filtered out
- Inconsistent identifiers
- Rounding values down to zero
- Charts only accepting primary muscle groups
- Historical compatibility problems

Fix the actual cause.

## 2. Include Relevant Secondary Contributions

Every muscle with a nonzero recorded contribution according to the approved exercise model should be represented appropriately.

Distinguish:

- Primary contribution
- Secondary contribution
- Minor or stabilizing contribution where modeled

Do not display all muscle groups as equally trained.

## 3. Example — Squats

For a conventional squat:

- Quadriceps are major contributors.
- Glutes contribute significantly.
- Hamstrings may contribute in a more limited or stabilizing role depending on movement mechanics.

The app should reflect these differences.

Do not falsely claim that a squat produces the same hamstring training stimulus as a leg curl or Romanian deadlift.

If hamstrings are modeled as a small contribution, display them appropriately rather than silently omitting them.

## 4. Weighted Contribution Logic

Use the application's existing weighted muscle contribution system where appropriate.

Audit how contributions are calculated from:

- Exercises performed
- Working sets completed
- Exercise classification
- Primary and secondary muscle roles
- Existing weighting factors

Do not use arbitrary percentages simply to make charts appear fuller.

Do not present these weights as exact muscle activation or hypertrophy percentages.

The purpose is an evidence-informed training distribution estimate.

## 5. Display Improvements

Ensure the panel includes secondary muscles without becoming confusing.

Possible treatments:

- Separate primary and secondary contributions
- Use proportional bar lengths
- Use different intensity levels
- Provide a clear legend

Avoid visually exaggerating tiny contributions.

If a contribution is nonzero but rounds below the display precision, use appropriate small-contribution formatting rather than falsely labeling it as zero.

Any meaningful visual changes require design alternatives and approval.

## 6. Synchronization With 3D Muscle Map

This is important.

The new 3D muscle map and the "Where the Work Went" panel must use consistent muscle contribution data.

The same squat workout should not:

- Highlight glutes on the 3D model while omitting them from the panel, or
- Report a muscle as trained in the panel while showing it as untrained on the model.

Use centralized muscle identifiers and contribution logic.

Where the 3D model contains finer anatomical subdivisions than the exercise database, define a clear, validated mapping between them.

## 7. Historical Workout Data

Ensure previous recorded workouts continue to produce accurate muscle distributions where exercise metadata is available.

Do not modify historical workout records merely to fix contribution calculations.

Handle legacy exercise records safely.

## 8. Testing

Test:

- Squats
- Romanian deadlifts
- Bench presses
- Rows
- Pull-ups
- Overhead presses
- Isolation exercises
- Exercises with several secondary muscles
- Exercises with missing metadata
- Completed versus planned sets
- Historical workouts

Verify consistency between:

- Exercise metadata
- "Where the Work Went"
- Muscle volume analytics
- 3D muscle map

---

# PART 11 — GRAPH TOOLTIP DISMISSAL

## Current Problem

When I touch or hover over a graph point, its information appears.

However, the tooltip sometimes remains visible even after I touch another part of the screen.

I want graph information to disappear naturally when the user interacts elsewhere.

## Required Behavior

When a graph tooltip is open:

- Touching another part of the screen should dismiss it.
- Clicking outside the graph should dismiss it.
- Interacting with another control should dismiss it.
- Navigating away should dismiss it.
- Selecting a point in another graph should update the appropriate active selection.

The tooltip must not remain floating over unrelated content.

## 1. Preserve Graph Interaction

Do not break the existing finger-drag interaction.

Users must still be able to:

- Touch the graph.
- Drag between points.
- See exact values.
- Inspect the selected date.
- Switch between data points.

Do not dismiss the tooltip merely because a finger moves within the graph.

## 2. Event Handling

Use reliable pointer and touch event management.

Distinguish:

- Touching inside the graph
- Dragging within the graph
- Releasing the touch
- Touching outside the graph
- Scrolling elsewhere
- Navigating away

Avoid global listeners that interfere with normal workout controls.

Clean up listeners when components unmount.

Handle pointer capture appropriately.

## 3. Desktop Behavior

For mouse interaction:

- Tooltip behavior should remain intuitive.
- Hover-based selection may disappear when the pointer leaves.
- Pinned selections should dismiss when clicking outside.
- Escape should dismiss an active pinned tooltip where appropriate.

## 4. Testing

Verify:

- Tooltip appears on graph interaction.
- Values are correct.
- Dragging remains smooth.
- Tapping outside dismisses immediately.
- Clicking outside dismisses.
- Scrolling away does not leave stale overlays.
- Switching screens dismisses the tooltip.
- Multiple charts do not leave overlapping tooltips.
- Mobile and desktop behavior remain correct.

---

# PART 12 — MOBILE-FIRST PERFORMANCE AND QUALITY

Gym Bro is primarily a mobile application.

The changes must work smoothly on real phones.

## 1. Responsive Testing

Test representative viewport widths:

- 320px
- 360px
- 375px
- 390px
- 414px
- 430px
- 768px

Also verify desktop compatibility.

## 2. Critical Mobile Areas

Prioritize:

- 3D model interaction
- Focus Mode layout
- Touch gestures
- Rest timer alerts
- Hamburger menu
- Graph tooltips
- Workout logging
- Muscle contribution visualization

## 3. Performance

Inspect:

- GPU usage
- 3D rendering performance
- Main-thread work
- Memory consumption
- Touch responsiveness
- Animation smoothness
- Unnecessary rerenders
- Asset size
- First-load time
- Offline asset loading
- Event listener cleanup

Avoid introducing excessive dependencies or heavyweight effects.

## 4. PWA Compatibility

Preserve:

- GitHub Pages deployment
- PWA installation
- Offline workout logging
- Existing update approval behavior
- Safe service worker caching
- Data persistence
- Local backup functionality

Do not reintroduce the issue where the app refreshes automatically before the user approves an available update.

---

# PART 13 — DATA SAFETY AND EXISTING FEATURES

Preserve all current user data and functionality.

Including:

- Workout history
- Active workouts
- Saved workout plans
- Training blocks
- Exercise library
- Custom exercises
- Exercise IDs
- Exercise history
- Strength progression
- RIR
- Goals
- Personal records
- Gains Dashboard
- Muscle contribution data
- Weekly Reviews
- Body measurements
- Weight tracking
- Progress photos
- Achievements
- Rest timer preferences
- Notifications
- Scheduling
- Appearance settings
- Backups

Do not reset local storage.

Do not overwrite historical data.

Do not introduce unnecessary database migrations.

If muscle classifications require adjustments, ensure compatibility with existing exercise records.

Keep Coach and other unrelated functionality unchanged unless directly affected by a specified requirement.

Do not introduce paid AI hosting or other unrelated external infrastructure.

---

# PART 14 — TESTING AND REGRESSION PREVENTION

Create or update automated tests and perform browser-based visual inspection wherever possible.

The critical acceptance tests are:

## 3D Muscle Map

- Model rotates freely.
- Zoom works.
- Muscle selection works.
- Correct muscles are highlighted.
- Front, back, and side anatomy are visible.
- Mobile performance is acceptable.
- No fake 3D implementation.
- Model does not break offline functionality.

## Weekly Review

- Removed from Gains.
- Still available in its dedicated location.
- Historical data remains intact.

## Graph Formatting

- No more than one decimal place in displayed graph values.
- Underlying data retains full precision.

## Focus Mode Animation

- Smooth exercise transitions.
- Smooth active-set movement.
- No unexpected page jumps.
- No animation glitches.
- Reduced-motion support.

## Rest Timer

- Sound works where supported.
- Countdown sounds play correctly.
- Completion alert is reliable.
- Music ducking or pausing is tested where supported.
- Fallback works where unsupported.
- Enlarged dismissal control works.
- No duplicate alerts.

## One-Screen Focus Mode

- No normal-use vertical scrolling.
- Essential controls visible.
- Responsive layout.
- Swipe navigation preserved.
- Keyboard behavior handled.
- No hidden or clipped content.

## Workout Toolbar

- Focus Mode remains visible.
- Secondary options are accessible in the hamburger menu.
- Existing actions remain functional.
- Horizontal options toolbar removed.

## Muscle Distribution

- Secondary contributions are included.
- Squats show glutes appropriately.
- Minor hamstring involvement is represented conservatively where modeled.
- 3D map and distribution panel agree.
- No historical data loss.

## Graph Tooltips

- Outside touch dismisses.
- Outside click dismisses.
- Dragging still works.
- Values remain accurate.
- No stale overlays.

## General Regression

Verify:

- Workout creation
- Set logging
- Workout saving
- Plan creation
- Exercise selection
- Training blocks
- Focus Mode
- Rest timer
- Gains Dashboard
- Weekly Review
- Progress charts
- Settings
- Backup/restore
- PWA updates
- Offline functionality

Do not claim tests passed unless they actually ran.

Clearly distinguish real-device testing from browser emulation.

---

# PART 15 — IMPLEMENTATION WORKFLOW

Follow this exact sequence.

## Phase 1 — Repository Audit

Review the existing architecture, functionality, and data models.

Identify the affected components and potential compatibility issues.

## Phase 2 — Technical Investigation

Investigate:

- Existing muscle map data and rendering
- Available 3D modeling options
- Secondary muscle aggregation
- Focus Mode viewport structure
- Rest timer audio
- Graph tooltip lifecycle
- Duplicate Weekly Review rendering

Document the important findings.

## Phase 3 — 3D Proof of Concept

Build a technically functional 3D anatomy prototype demonstrating:

- Actual geometry
- Finger rotation
- Zoom
- Muscle selection
- Independent highlighting

Do not spend excessive time polishing an approach that cannot meet the functional requirements.

## Phase 4 — Visual Design Review

Present:

1. Three genuine 3D muscle map alternatives.
2. Three one-screen Focus Mode layouts.
3. Relevant Focus Mode animation options.
4. Three workout hamburger menu treatments.
5. Three rest timer completion interface concepts.

Use actual visual previews and interactive demonstrations where possible.

**Wait for my aesthetic selections before final implementation.**

## Phase 5 — Independent Functional Fixes

Implement nonvisual changes that do not require design approval:

- Remove duplicate Weekly Review
- Standardize graph display formatting
- Fix tooltip dismissal
- Investigate and repair rest timer audio
- Improve secondary muscle calculations

Keep these changes testable independently.

## Phase 6 — Approved 3D Model Integration

Implement the chosen anatomical design and connect it to existing exercise and muscle data.

Verify correct highlighting and interactive selection.

## Phase 7 — Approved Focus Mode Improvements

Implement:

- Selected one-screen layout
- Swipe and set-transition animation
- Simplified toolbar
- Rest timer integration
- Large completion-alert controls

## Phase 8 — Feature Integration

Ensure:

- 3D model and "Where the Work Went" share muscle data.
- Focus Mode animations preserve workout state.
- Rest timer does not conflict with Focus Mode.
- Graph formatting and tooltips remain consistent.
- Gains Dashboard remains intact after removing the duplicate review.

## Phase 9 — Mobile Performance Audit

Test the actual rendered application.

Optimize 3D rendering, animations, touch handling, and viewport layouts.

## Phase 10 — Regression Testing

Run automated and browser-based tests.

Fix confirmed issues.

## Phase 11 — Branch Preview

Deploy a safe, isolated development preview.

Verify the preview URL and mobile functionality.

## Phase 12 — Final Report

Document the completed work, approved designs, test results, limitations, and merge status.

Do not merge into main.

---

# PART 16 — FINAL DELIVERABLES

## Before Design Approval

Provide:

1. Three interactive 3D anatomical model concepts.
2. Actual rotation and zoom demonstrations.
3. Primary and secondary muscle highlighting examples.
4. Three one-screen Focus Mode layouts.
5. Focus Mode motion demonstrations.
6. Three top-menu concepts.
7. Three rest timer completion interface concepts.
8. Light and dark mode previews.
9. Professional recommendations.
10. A design gallery URL where possible.

## After Implementation

Provide:

### 1. Development Branch
Exact branch name.

### 2. Pull Request
Clickable PR URL, if created.

### 3. Working Preview
Verified browser-accessible preview.

### 4. 3D Muscle Map
Explain:

- Model source
- License
- Rendering technology
- Mesh structure
- Muscle highlighting
- Rotation and zoom
- Mobile optimization
- Fallback behavior

### 5. Weekly Review
Confirm duplicate removal from Gains without affecting the dedicated review.

### 6. Graph Formatting
Confirm consistent maximum one-decimal display throughout all graphs.

### 7. Focus Mode
Explain the approved layout and animation improvements.

### 8. Rest Timer
Explain the audio fix, available music interruption behavior, fallback limitations, and enlarged completion control.

### 9. Workout Toolbar
Show the new Focus Mode and hamburger menu arrangement.

### 10. Muscle Contribution Analysis
Explain corrections for secondary muscle contributions and synchronization with the 3D model.

### 11. Graph Tooltips
Explain outside-tap dismissal behavior and touch-drag compatibility.

### 12. Testing
List actual tests performed and their results.

### 13. Performance
Document meaningful observations about mobile responsiveness, rendering, and memory use.

### 14. Data Protection
Explain how existing user records were preserved.

### 15. Known Limitations
Document unresolved problems, unsupported browser capabilities, and unverified platforms.

### 16. Merge Status
Confirm that nothing has been merged into `main`.

Never invent screenshots, preview URLs, completed features, or test results.

---

# FINAL QUALITY STANDARD

This update should make Gym Bro feel substantially more advanced while remaining intuitive and easy to use.

The 3D muscle map should become a signature feature of the application.

It should be anatomically credible, visually beautiful, responsive, and genuinely interactive.

Focus Mode should feel like a dedicated mobile workout interface with smooth transitions and no unnecessary scrolling.

Rest timer alerts should be reliable, clear, and easy to dismiss.

Graphs should be readable, accurate, and intuitive.

Muscle training summaries must show meaningful secondary involvement rather than incorrectly implying that only primary muscles were trained.

Every improvement should integrate naturally with the rest of Gym Bro.

## NON-NEGOTIABLE REQUIREMENTS

1. Work exclusively on a separate development branch.
2. Use the supplied anatomical image as a visual reference.
3. Implement a genuine interactive 3D model, not fake rotation.
4. Present several visual options and wait for my selection.
5. Preserve all existing user data and functionality.
6. Prioritize mobile usability and performance.
7. Use accurate, evidence-informed muscle classifications.
8. Do not introduce paid infrastructure or unlicensed assets.
9. Provide a working preview wherever technically possible.
10. Do not merge into `main` without my explicit authorization.

**Do not stop when the application merely compiles. Verify the actual mobile experience, inspect the 3D interactions, test workout data integrity, and refine the result to a professional standard.**