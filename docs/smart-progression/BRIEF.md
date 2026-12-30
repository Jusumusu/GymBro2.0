# GYM BRO — SMART EXERCISE PROGRESSION, WORKOUT PERSONALIZATION & MOBILE POLISH

## YOUR ROLE

Act as an integrated team of senior professionals:

- Principal Frontend Engineer
- Senior Mobile UI/UX Designer
- Fitness Product Manager
- Strength Training and Exercise Science Specialist
- Motion and Interaction Designer
- PWA and Mobile Audio Engineer
- Recommendation Systems Engineer
- Design System Specialist
- Quality Assurance Engineer

Your mission is to improve the existing **Gym Bro** fitness application through eight targeted upgrades.

The improvements are:

1. Simplify Focus Mode and eliminate unnecessary visual clutter.
2. Introduce optional exercise-variation progression through an interactive Progression Map.
3. Investigate and correct the slight blur affecting the top of the application.
4. Make rest timer alerts clearly audible over background music wherever technically supported.
5. Make buttons more polished, responsive, and visually satisfying through consistent animations and interaction feedback.
6. Automatically recommend the most likely workout for the current day based on the user's previous workout patterns.
7. Correct the installed mobile application's icon so it displays the current approved Gym Bro logo.
8. Conduct a comprehensive consistency audit and correct confirmed visual, functional, and interaction defects.

The overarching goal is to make Gym Bro smarter, cleaner, more personalized, and more professional.

This is not authorization for an unrelated application redesign.

Preserve all existing workout data, functionality, preferences, historical records, and the application's current approved design identity.

---

# PART 1 — DEVELOPMENT SAFETY AND GIT WORKFLOW

Before making modifications:

1. Inspect the current repository, architecture, Git state, and relevant existing functionality.
2. Identify the latest stable application version.
3. Review any relevant unmerged development branches.
4. Identify how workouts, progression, Focus Mode, audio, settings, and PWA assets are currently implemented.
5. Check for uncommitted changes and existing tests.

Create a separate branch:

`feature/smart-progression-mobile-refinement`

If the branch already exists, inspect it before continuing.

Requirements:

- Work exclusively on the development branch.
- Do not modify or merge into `main`.
- Make incremental, descriptive commits.
- Preserve rollback capability.
- Do not reset local storage.
- Do not overwrite existing workout history.
- Do not introduce paid infrastructure without authorization.

When implementation is ready, create a pull request targeting `main`, if repository permissions allow.

Provide a working browser preview that I can test on mobile.

Ensure preview environments do not interfere with production storage, service workers, or application caches.

**Do not merge into main until I explicitly authorize it.**

---

# PART 2 — MANDATORY VISUAL DESIGN APPROVAL

## Permanent Requirement

Whenever a change involves a meaningful aesthetic decision, present several visual alternatives before implementing the final design.

This applies particularly to:

- Focus Mode simplification
- Exercise Progression Map
- Button styling and animations
- Workout recommendation presentation
- Any substantial changes identified during the consistency audit

For each major visual change:

1. Create three genuinely different design concepts.
2. Provide screenshots, realistic mockups, or interactive browser prototypes.
3. Show light and dark mode versions where relevant.
4. Explain the advantages and disadvantages of each.
5. Recommend the strongest option.
6. Allow me to choose or combine concepts.
7. Wait for my explicit approval before implementing the final visual treatment.

Do not create three nearly identical designs with minor color differences.

Group related design decisions into a coherent review package.

Technical investigations, nonvisual code changes, data preparation, and tests may proceed independently.

Straightforward bug fixes that preserve the approved appearance do not require a separate aesthetic decision.

**Do not finalize unapproved visual changes.**

---

# PART 3 — FOCUS MODE: CLEANER, SIMPLER, LESS DISTRACTING

## Current Problem

Focus Mode feels too cluttered.

There is too much information competing for attention during a workout.

I want it to feel like a dedicated training interface that helps me concentrate on the exercise and set I'm currently performing.

It should look minimal, modern, and highly polished.

## 1. Audit the Existing Interface

Review every visible element in Focus Mode.

Identify:

- Essential information
- Useful but secondary information
- Redundant information
- Duplicated controls
- Unnecessary labels
- Excessive borders or containers
- Overly prominent statistics
- Competing visual highlights
- Inefficient spacing
- Unnecessary navigation elements

Do not remove useful functionality.

Instead, determine which information should be visible immediately and which can be accessed when needed.

## 2. Establish a Clear Information Hierarchy

Focus Mode should prioritize:

1. Current exercise
2. Current set
3. Weight
4. Repetitions
5. RIR, where enabled
6. Set completion
7. Previous performance
8. Rest timer, when active

Additional information should be visually secondary or accessible on demand.

The current action should always be obvious.

## 3. Reduce Visual Clutter

Consider:

- Fewer card boundaries
- Less unnecessary text
- Better spacing
- Reduced decorative elements
- Compact secondary controls
- More consistent typography
- Fewer competing accent colors
- Cleaner set highlighting
- Collapsible exercise information
- Minimal navigation indicators

Do not make the experience look empty or unfinished.

The goal is intentional simplicity.

## 4. Maintain the Single-Screen Experience

Preserve the existing objective that Focus Mode should fit within one mobile viewport during normal use.

Avoid unnecessary vertical scrolling.

Ensure users can access essential controls without scrolling.

Account for:

- Different phone sizes
- Safe areas
- Mobile keyboards
- Large text settings
- Rest timer visibility
- Exercise switching

If accessibility settings or very small screens make scrolling unavoidable, prioritize usability rather than clipping essential controls.

## 5. Preserve Existing Functionality

Do not break:

- Set logging
- Weight input
- Rep input
- RIR
- Previous performance
- Set completion
- Completed-set styling
- Rest timer
- Horizontal exercise navigation
- Workout saving
- Exercise notes
- Superset navigation
- Workout restoration

All existing capabilities must remain available.

## 6. Present Three Minimalist Layout Concepts

### Concept A — Pure Focus

The current set occupies most of the available screen.

Only the most important logging controls are visible.

Previous performance and other information are condensed.

### Concept B — Performance Minimal

A clean balance between current-set controls, previous performance, and exercise progress.

Everything remains visible but with a significantly more restrained layout.

### Concept C — Progressive Disclosure

A very minimal primary interface with compact expandable sections for secondary information.

This concept should make the main workout screen extremely clean without hiding useful tools permanently.

Create realistic mobile prototypes.

Show:

- An active set
- A completed set
- An active rest timer
- Exercise navigation
- Keyboard interaction

Recommend the strongest layout.

**Wait for my selection before final visual implementation.**

---

# PART 4 — OPTIONAL EXERCISE VARIATION PROGRESSION MAP

## Primary Objective

Gym Bro currently focuses on progression through repetitions, load, and performance.

I want progression to also include advancing from simpler exercise variations to more difficult ones when appropriate.

For example:

Bent-Knee Raises → Straight-Leg Raises

The system should recommend meaningful exercise-variation progression based on the user's training history and demonstrated ability.

This must be optional.

Users who prefer traditional weight and repetition progression should not be forced to use it.

## 1. New Progression Type

Introduce:

**Exercise Variation Progression**

This should complement the existing progressive overload engine.

Users should be able to progress through:

- Increased repetitions
- Increased load
- Improved control or range of motion, when recorded
- Reduced assistance
- More challenging exercise variations

Do not replace existing progression methods.

## 2. Opt-In Functionality

Add an optional preference for exercise-variation progression.

Consider:

- Global On/Off setting
- Per-exercise opt-in or opt-out
- Ability to dismiss recommendations
- Ability to choose a preferred progression pathway

Default behavior should preserve existing progression logic until the user opts in.

Do not automatically change existing workout plans.

## 3. Progression Map

Create an interactive progression map showing related exercise variations and possible advancement paths.

For example:

**Core Progression**

Bent-Knee Raise → Controlled Straight-Leg Raise → More Challenging Hanging Leg Raise Variations

**Pull-Up Progression**

Assisted Pull-Up → Less-Assisted Pull-Up → Unassisted Pull-Up → Weighted Pull-Up

**Push-Up Progression**

Incline Push-Up → Floor Push-Up → More Challenging Push-Up Variations

**Squat Progression**

Supported Bodyweight Squat → Bodyweight Squat → Appropriately Loaded Squat Variations

These are illustrative examples rather than universal difficulty rankings.

Exercise progression depends on technique, strength, mobility, equipment, and the individual's goals.

Do not assume every exercise has one universally correct progression pathway.

## 4. Progression Map Data Structure

Use a structured graph of exercise relationships.

Each exercise variation should have:

- Stable exercise ID
- Related variations
- Relevant prerequisites
- Equipment requirements
- Movement pattern
- Muscle-group classification
- Difficulty considerations
- Appropriate progression suggestions
- Optional regression alternatives

Support branching pathways rather than forcing every exercise into one linear ladder.

For example, a user might progress toward weighted pull-ups or toward a different pulling variation depending on their goal.

Ensure the progression map integrates with the existing exercise database.

Do not duplicate exercise records unnecessarily.

## 5. Readiness Recommendations

When enough relevant data exists, Gym Bro may suggest that a user consider a more challenging variation.

Possible factors:

- Recent comparable exercise performance
- Completed repetitions
- Number of sets
- Consistent performance across sessions
- RIR where recorded
- Assistance level
- Existing progression preferences
- Equipment availability
- User feedback

Do not recommend harder variations solely because the user completed one successful set.

Do not present a numeric readiness score as scientifically validated if it is based on heuristic rules.

Where information is insufficient, indicate that the app cannot yet determine readiness confidently.

## 6. Explain Recommendations

Provide clear reasons for progression suggestions.

Example:

"You've consistently completed your knee raise target across several sessions. You may be ready to try straight-leg raises while maintaining controlled technique."

Other examples:

"Try reducing assistance on your next pull-up session."

"Your current variation is still progressing. Continue building repetitions before moving to a harder variation."

Avoid vague messages such as "Level Up Available" without context.

## 7. User Confirmation

The system must never automatically replace an exercise.

When recommending progression:

1. Display the suggested variation.
2. Explain why it may be appropriate.
3. Allow the user to review the exercise.
4. Allow the user to accept, dismiss, or postpone it.
5. Require confirmation before updating a workout plan.

Preserve existing training history.

Treat progression recommendations as suggestions, not medical or professional assessments of physical readiness.

## 8. Progression and Regression

Allow users to move backward to an easier variation without treating it as failure.

For example:

A user might temporarily return from straight-leg raises to bent-knee raises because of technique, fatigue, or equipment limitations.

This should not produce misleading achievement or regression messages.

Support different progression pathways for different goals.

## 9. Training History Integrity

Every exercise must retain its unique historical record.

Do not combine personal records from different variations as though they were identical movements.

For example:

- Hanging knee raises
- Hanging straight-leg raises
- Weighted hanging leg raises

These may be related but should not automatically share the same performance records.

The Progression Map may display their relationship without merging their statistics.

## 10. Exercise Science Requirements

Use evidence-informed progression principles.

Account for:

- Exercise technique
- Full and controlled range of motion where appropriate
- Individual readiness
- Training experience
- Joint comfort
- Relative difficulty
- Equipment
- Exercise-specific mechanics

Avoid universal statements that one variation is always superior.

Do not prescribe progression through pain or discomfort.

Do not create unsupported biomechanical classifications.

## 11. Design Options

Present three distinct Progression Map interfaces.

### Concept A — Progression Tree

A visually organized tree showing exercise variations and branching pathways.

### Concept B — Horizontal Exercise Journey

A clean sequence of exercise stages with compact cards and progression indicators.

### Concept C — Interactive Progression Network

A more advanced connected map allowing users to explore related variations and alternative pathways.

All three must remain usable on mobile.

Show:

- Current exercise
- Previous variation
- Suggested next variation
- Alternative progression paths
- Completed or attempted variations
- Locked or not-yet-recommended states where appropriate

Do not create visually misleading locked states that imply inaccessible functionality.

Recommend the clearest approach.

Wait for my approval.

## 12. Testing

Verify:

- Opt-in and opt-out
- Per-exercise preferences
- Correct exercise relationships
- Progression recommendations
- Insufficient-data behavior
- Branching progression paths
- Regression to easier variations
- Exercise substitutions
- Workout-plan integration
- Historical records
- Personal record separation
- Backup compatibility
- Mobile usability

---

# PART 5 — INVESTIGATE BLUR AT THE TOP OF THE PAGE

## Current Problem

The top portion of the application appears slightly blurred.

I want to make sure this blur is not affecting important content, readability, navigation, or user interaction.

Determine whether this is intentional Liquid Glass styling or an unintended visual defect.

## 1. Visual Investigation

Inspect the top of the application on actual rendered screens.

Review:

- Sticky headers
- Navigation containers
- Liquid Glass effects
- Background blur
- Backdrop filters
- Overlay layers
- Pseudo-elements
- Gradients
- Opacity
- Overflow clipping
- Z-index and stacking contexts
- Transform properties
- Safe-area positioning
- Scroll-related effects

Identify exactly what is causing the blur.

## 2. Protect Important Information

Ensure the blur does not interfere with:

- Page titles
- Workout controls
- Navigation icons
- Exercise information
- Progress indicators
- Buttons
- Touch targets
- Text readability

No functional content should become unintentionally blurry or difficult to interact with.

## 3. Preserve Intentional Design

Do not remove approved Liquid Glass styling unnecessarily.

If the blur is intentional, ensure it is applied to appropriate background layers rather than the foreground content.

Avoid blurring entire containers containing text or interactive elements.

## 4. Technical Correction

Where a genuine defect exists:

- Correct the responsible CSS or rendering behavior.
- Avoid arbitrary offsets or temporary visual patches.
- Verify scrolling and sticky-header behavior.
- Preserve correct layering.

If the correction would meaningfully alter the approved aesthetic, present visual alternatives before proceeding.

## 5. Testing

Test:

- Top of page at rest
- Scrolling
- Sticky headers
- Different screen sizes
- Light mode
- Dark mode
- Focus Mode
- Active workouts
- Gains Dashboard
- Settings
- Safari and Chrome where available

Provide before-and-after screenshots of confirmed issues.

---

# PART 6 — REST TIMER AUDIO OVER BACKGROUND MUSIC

## Current Problem

Rest timer sounds are difficult or impossible to hear when music is playing.

I want the countdown and completion alert to remain clearly noticeable, even when listening to music through another application.

Ideally, Gym Bro should temporarily lower the volume of background audio or pause it while the timer plays its alert.

## 1. Investigate Browser Audio Capabilities

Review:

- Web Audio API
- HTML audio playback
- Mobile autoplay restrictions
- User interaction requirements
- Audio Session API
- Browser audio focus behavior
- iOS Safari
- Installed iPhone PWAs
- Android Chrome
- Installed Android PWAs
- Bluetooth headphones and speakers where testable

Investigate support for temporary audio ducking or interruption.

The Audio Session API may expose modes such as:

- `transient`
- `transient-solo`

Where supported, these can influence how browser audio interacts with other audio applications.

However, browser support is limited and platform behavior varies.

Do not assume Gym Bro can directly modify the volume of Spotify, Apple Music, or other apps.

## 2. Desired Audio Behavior

When the rest timer approaches completion:

1. The user is listening to music.
2. The final five-second countdown begins.
3. Gym Bro's audio cues become clearly audible.
4. Background audio is temporarily reduced or interrupted where supported.
5. The completion sound is clearly distinguishable.
6. Normal background audio playback continues or resumes according to platform behavior.

Avoid permanently interrupting music.

Do not request exclusive audio focus for the entire workout or rest period unnecessarily.

## 3. Audio Session Management

Where supported, experiment with appropriate audio-session behavior for short notification sounds.

Feature-detect the API.

Handle unsupported browsers gracefully.

If temporary exclusive audio is used, ensure Gym Bro returns to an appropriate audio-session state after the alert.

Do not repeatedly interrupt background music because a timer state changes or a component rerenders.

## 4. Audio Reliability

Fix any existing issues preventing countdown or completion sounds from playing.

Ensure:

- Audio is initialized appropriately.
- Timer sounds respect user preferences.
- Sounds do not overlap unexpectedly.
- Pause and resume work.
- Reset and skip cancel pending sounds.
- Alerts do not play repeatedly after expiry.
- Background/foreground transitions do not replay old countdown sounds.

## 5. Graceful Fallback

Where external audio ducking is unsupported:

- Play a clear in-app countdown when audio playback is permitted.
- Provide a distinct completion alert.
- Support vibration where available.
- Display a prominent visual completion state.
- Inform the user of relevant platform limitations if necessary.

Do not falsely claim that other music will be lowered on devices where it cannot be verified.

## 6. Audio Preferences

Preserve the existing timer sound settings.

Where useful, offer simple options such as:

- Countdown sounds On/Off
- Completion alert On/Off
- Vibration On/Off
- Prefer prominent audio interruption where supported

Avoid adding an overly complicated audio settings interface.

Any meaningful new visual controls require design approval.

## 7. Testing

Test with:

- No background audio
- Music from another app
- Bluetooth headphones
- Phone speakers
- Timer pause
- Timer resume
- Timer reset
- Timer skip
- Phone backgrounding
- Returning to Gym Bro
- Sound disabled
- Vibration enabled
- Timer completion
- Multiple consecutive timers

Clearly document which audio-interruption behaviors are supported, tested, unsupported, or unverified.

---

# PART 7 — BUTTON ANIMATIONS & INTERACTION POLISH

## Current Problem

Many buttons feel visually plain.

I want them to look and feel more polished, modern, and responsive.

Introduce subtle, professional animations and interaction feedback throughout the application.

However, avoid making the interface excessively animated or visually distracting.

## 1. Audit Existing Buttons

Inspect:

- Primary action buttons
- Secondary buttons
- Set completion controls
- Exercise selection
- Navigation buttons
- Settings controls
- Dialog actions
- Workout start buttons
- Workout save actions
- Progression controls
- Rest timer controls
- Other common interactive elements

Identify inconsistent styling and feedback behavior.

## 2. Improve Interaction States

Ensure buttons have clearly defined states:

- Default
- Pressed
- Hovered, where relevant
- Focused
- Disabled
- Loading
- Success
- Error, where applicable

Each state should feel intentional.

## 3. Explore Microinteractions

Consider:

- Subtle press scaling
- Refined color transitions
- Soft highlights
- Smooth elevation changes
- Delicate border transitions
- Small completion animations
- Consistent loading feedback
- Appropriate haptic feedback where supported

Avoid:

- Excessive bouncing
- Constant movement
- Large glowing effects
- Unnecessary particles
- Long press animations
- Motion that delays button functionality

The app should feel premium, not playful or cartoonish.

## 4. Create Three Button Interaction Concepts

### Concept A — Minimal Premium

Subtle press feedback, clean typography, and restrained state changes.

### Concept B — Soft Physical Response

A slight compression or elevation effect that gives buttons a tactile, responsive feel.

### Concept C — Refined Liquid Interaction

A subtle combination of surface highlighting, translucency, and smooth motion inspired by modern glass-based interfaces.

Each concept should include realistic demonstrations of:

- Primary buttons
- Secondary buttons
- Set completion buttons
- Navigation actions
- Disabled states
- Pressed states

Show the same components in each style.

Provide interactive examples where possible.

## 5. Consistency Across the Application

Once I approve a concept:

- Apply it through shared components or design tokens.
- Use consistent motion timing.
- Use a coherent easing system.
- Avoid one-off animations.
- Preserve existing color semantics.
- Maintain light and dark compatibility.

Do not create inconsistent interaction styles on different screens.

## 6. Performance

Prefer efficient animation properties.

Avoid excessive JavaScript-driven effects for simple button interactions.

Maintain immediate input feedback.

Prevent duplicate actions during rapid tapping.

Respect reduced-motion preferences.

## 7. Accessibility

Maintain:

- Clear focus indicators
- Comfortable touch targets
- Readable labels
- Accessible contrast
- Usable disabled states
- Nonanimated alternatives where appropriate

## 8. Approval

Present the three styles first.

**Do not implement the final button-wide redesign until I choose a direction.**

---

# PART 8 — INTELLIGENT DAILY WORKOUT RECOMMENDATIONS

## Primary Objective

The workout displayed at the top of Gym Bro's main page should intelligently adapt to the user's training habits.

Instead of showing a fixed workout or simply displaying the last-used plan, it should suggest the workout the user is most likely to perform that day.

This should happen automatically using existing local workout history.

Do not require paid AI infrastructure.

## 1. Analyze Workout Patterns

Use relevant historical information such as:

- Completed workout dates
- Day of week
- Workout plan selected
- Frequency of each plan
- Recent training activity
- Recurring workout schedules
- Workout rotation patterns
- User preferences
- Last completed workout
- Current training block, where implemented

Identify which workout is most likely to be appropriate for the current day.

## 2. Day-of-Week Awareness

For example:

If a user typically performs:

- Full Body A on Monday
- Full Body B on Wednesday
- Full Body C on Friday

Then on Wednesday, Gym Bro should usually suggest Full Body B.

Do not rely solely on the most recently used plan.

Respect the user's local calendar day and time zone.

Handle week boundaries correctly.

## 3. Scheduling Priority

If the user has a recurring workout explicitly scheduled for today, consider that stronger evidence than historical patterns.

Use a sensible decision hierarchy:

1. Explicitly selected or pinned workout for today
2. Today's scheduled workout
3. Current training block
4. Strong historical day-of-week pattern
5. Recent workout rotation
6. Sensible fallback recommendation

Ensure that a completed workout is not repeatedly suggested as though it has not been performed.

Do not automatically treat every day as a training day.

## 4. Pattern Learning

Use a lightweight local recommendation system.

Potential factors:

- Frequency of a plan on this weekday
- Recency of matching workouts
- Regularity of the schedule
- Whether a plan has already been completed recently
- Repetition patterns
- Current training block
- Explicit user selections

Use deterministic, explainable scoring or other appropriately lightweight local logic.

Do not introduce machine learning services unnecessarily.

Avoid overfitting to a small number of workouts.

## 5. Insufficient History

If the user has very little data:

- Do not pretend to know their habits.
- Use existing schedules or plan preferences where available.
- Fall back to the existing home-screen behavior.
- Present a neutral recommendation rather than an invented prediction.

The system should improve as more workouts are recorded.

## 6. Explain the Recommendation

Where useful, provide a short explanation.

Examples:

"Usually your Wednesday workout."

"Scheduled for today."

"Next workout in your training block."

"Based on your recent routine."

Keep the explanation unobtrusive.

Do not overstate confidence.

## 7. User Control

The user must remain able to:

- Select another workout
- Start any saved plan
- Override the recommendation
- Pin a preferred plan where supported
- Follow the existing schedule
- Decline a suggestion

A recommendation should never automatically start a workout.

Do not silently modify workout plans or recurring schedules.

## 8. Privacy

Perform recommendation calculations locally using existing stored workout information.

Do not upload workout history to external services.

Do not require user accounts or cloud AI infrastructure.

## 9. Visual Design

The recommended workout should feel like a useful part of the existing home screen.

Avoid making the recommendation card excessively large.

Prioritize:

- Workout name
- Relevant schedule information
- Clear start action
- Optional short reasoning
- Easy access to other plans

If substantial aesthetic changes are proposed, present three visual concepts before implementation.

## 10. Testing

Create representative test cases.

### Scenario A — Consistent Schedule

The user follows a regular Monday/Wednesday/Friday schedule.

Recommendations should follow that pattern.

### Scenario B — Irregular Training

The user works out on different days.

The system should avoid inventing a strong pattern.

### Scenario C — Multiple Plans

The user rotates between several workout plans.

Recommendations should consider the rotation.

### Scenario D — Scheduled Workout

A recurring workout exists today.

The recommendation should prioritize the explicit schedule unless overridden.

### Scenario E — Workout Already Completed

The user has already completed today's planned workout.

Do not repeatedly prompt them to start the same workout.

### Scenario F — New User

Insufficient historical data exists.

Use sensible fallback behavior.

### Scenario G — Changing Habits

The user changes their training days.

Recommendations should gradually adapt.

### Scenario H — Training Block

A current block specifies a particular workout.

The system should respect the block's planned session structure.

Verify recommendations remain deterministic, explainable, and nonintrusive.

---

# PART 9 — FIX INSTALLED PHONE APP ICON

## Current Problem

The installed Gym Bro application on my phone does not display the correct current logo.

I want the downloaded/installed app icon to match Gym Bro's latest approved branding.

## 1. Investigate Current Assets

Inspect:

- Web app manifest
- Manifest icon entries
- Apple touch icon
- Favicons
- Maskable icons
- Shortcut icons
- App icon source files
- HTML metadata
- Service worker caching
- Asset paths
- GitHub Pages deployment paths
- Versioning and cache behavior

Determine why the installed app uses the wrong icon.

## 2. Use the Existing Approved Logo

Identify the latest approved Gym Bro logo already present in the repository or project assets.

Use this logo as the authoritative brand source.

Do not independently invent a new logo.

Do not reuse an outdated green logo if a newer logo was approved.

If the approved logo asset cannot be identified reliably, present the existing candidates for confirmation rather than substituting an arbitrary design.

## 3. Generate Correct Icon Assets

Create the required icon variants for appropriate platforms.

Include suitable:

- Standard PWA icons
- High-resolution PWA icons
- Maskable icons
- Apple touch icon
- Favicon variants

Use appropriate dimensions, safe margins, and background treatments.

Ensure the logo remains recognizable at small sizes.

Avoid clipping on Android adaptive icon masks.

Ensure iOS receives the intended icon artwork.

## 4. Correct Manifest and Metadata

Update relevant references so they consistently point to the approved logo.

Verify:

- Correct file paths
- Correct image dimensions
- Correct image formats
- Correct MIME types
- Correct manifest configuration
- Correct Apple touch icon reference
- Correct GitHub Pages base paths
- No references to obsolete assets

## 5. Installed App Caching

Investigate how installed PWAs cache their icons.

A new manifest or icon file does not necessarily cause an already installed app to update its Home Screen icon immediately.

Use appropriate versioned assets and caching strategies.

Do not clear all application storage or user data to force an icon refresh.

Preserve the controlled PWA update process.

Do not trigger an unwanted app reload.

## 6. Installation Testing

Test:

- Fresh Android installation
- Fresh iPhone Home Screen installation
- Existing installed application update where possible
- Standard icon display
- Maskable icon behavior
- Light/dark Home Screen environments where relevant
- Browser favicon
- Offline startup

Document any operating-system-specific caching limitations.

If reinstalling the Home Screen shortcut is necessary on a particular platform, provide safe instructions that avoid unexpected data loss.

## 7. Acceptance Criteria

The installed app should display the latest approved Gym Bro logo wherever the platform allows the application to control that icon.

Do not claim that every existing installed shortcut will update immediately unless verified.

---

# PART 10 — APPLICATION-WIDE CONSISTENCY AUDIT

## Primary Objective

Inspect the entire Gym Bro application for inconsistencies and correct confirmed defects.

This should be a systematic professional quality audit rather than an uncontrolled redesign.

## 1. Visual Consistency

Inspect:

- Typography
- Spacing
- Colors
- Borders
- Corner radii
- Icons
- Cards
- Buttons
- Input fields
- Navigation
- Modal dialogs
- Light and dark modes
- Liquid Glass elements
- Section headings
- Progress indicators

Identify places where the app feels visually inconsistent.

## 2. Layout Quality

Check:

- Horizontal alignment
- Vertical alignment
- Optical centering
- Text wrapping
- Component dimensions
- Padding and margins
- Safe-area handling
- Overflow
- Sticky headers
- Bottom navigation
- Mobile keyboard behavior

Correct genuine alignment and rendering defects.

Do not introduce unrelated aesthetic changes without approval.

## 3. Functional Consistency

Review behavior across screens.

For example:

- Completed sets should look and behave consistently.
- Progression recommendations should use the same authoritative training logic.
- Exercise naming should be consistent.
- Muscle contributions should agree across different visualizations.
- Timer settings should apply consistently.
- Date and time preferences should be respected.
- Progress graphs should use consistent number formatting.
- Workout state should persist across navigation.
- Settings should accurately reflect saved preferences.

Avoid duplicate implementations that produce contradictory behavior.

## 4. Interaction Consistency

Review:

- Button feedback
- Navigation gestures
- Exercise switching
- Focus Mode
- Swipe interactions
- Chart interaction
- Menus
- Modals
- Rest timer controls
- Workout completion
- Notifications

Look for unexpected or inconsistent behavior.

## 5. Data Integrity

Check for:

- Incorrect state synchronization
- Duplicate data
- Inconsistent calculations
- Missing historical references
- Unexpected plan mutations
- Failed saves
- Conflicting settings
- Incorrect progress indicators
- Broken migrations

Do not modify historical records simply to make displayed values appear consistent.

## 6. Scope Control

Categorize discovered issues as:

**A — Confirmed Functional Bugs**

Fix within the development branch where safe and directly justified.

**B — Minor Visual Defects**

Correct when the fix preserves the approved design.

**C — Meaningful Aesthetic Changes**

Present alternatives and request approval.

**D — Major Architectural Problems**

Document and recommend a safe approach before undertaking extensive refactoring.

Do not expand the update into a complete rebuild.

Do not remove working functionality for the sake of simplification.

## 7. Audit Report

Provide a concise record containing:

- Issue identified
- Location
- Cause
- Fix applied
- Verification method
- Any remaining limitations

Distinguish confirmed bugs from subjective design recommendations.

---

# PART 11 — CROSS-FEATURE INTEGRATION

All improvements must work together.

## Focus Mode + Button Animations

The new button interactions should complement the minimalist Focus Mode design.

Do not introduce distracting motion into a screen specifically intended to reduce distractions.

## Progression Map + Existing Progression Engine

Exercise-variation progression must complement load, repetitions, and RIR-based progression.

Do not generate contradictory recommendations.

## Progression Map + Exercise Library

Use existing stable exercise IDs and appropriate exercise relationships.

## Progression Map + Workout History

Preserve distinct performance records for different variations.

## Daily Workout Recommendation + Scheduling

Recurring schedules and training blocks should remain authoritative when applicable.

## Daily Workout Recommendation + Workout Completion

Completing the suggested workout should update the recommendation appropriately without unnecessary prompts.

## Timer Audio + Focus Mode

Audio alerts should work consistently whether the user is in normal workout mode or Focus Mode.

## App Icon + PWA Updates

Correcting icon assets must not reintroduce automatic app refreshes or erase workout data.

## Global Animation System

Any approved button interactions should use consistent timing and motion principles across the application.

---

# PART 12 — MOBILE-FIRST OPTIMIZATION

Gym Bro is primarily used on phones.

All new functionality must work smoothly on mobile.

Test representative viewport widths:

- 320px
- 360px
- 375px
- 390px
- 414px
- 430px
- 768px

Also preserve desktop compatibility.

Pay particular attention to:

- Focus Mode
- Progression Map
- Workout recommendations
- Touch feedback
- Rest timer audio
- Header blur
- App installation
- Settings
- Screen transitions

Ensure:

- No horizontal overflow
- No clipped controls
- Comfortable touch targets
- Smooth animations
- Accurate safe-area positioning
- Responsive layouts
- Reliable keyboard behavior
- No unexpected page jumps
- No excessive loading times

Respect reduced-motion and accessibility preferences.

Preserve offline workout functionality.

---

# PART 13 — DATA SAFETY AND BACKWARD COMPATIBILITY

Preserve all existing:

- Workout history
- Active workouts
- Workout plans
- Custom exercises
- Exercise IDs
- Personal records
- Progression history
- RIR values
- Training blocks
- Recurring schedules
- Muscle map information
- Goals
- Achievements
- Gains Dashboard
- Weekly Check-Ins
- Exercise notes
- Rest timer preferences
- Notifications
- Body weight tracking
- Measurements
- Progress photos
- App appearance settings
- Backups

Do not reset local storage.

Do not delete or overwrite historical records.

Use versioned, backward-compatible schema changes where necessary.

Ensure new progression-map data can be exported and restored using the existing backup system.

Keep preview data isolated from production.

Preserve GitHub Pages compatibility.

Do not introduce paid infrastructure or dedicated AI hosting.

---

# PART 14 — COMPREHENSIVE TESTING

Run relevant automated, integration, and browser-based tests.

## Focus Mode

- Minimal layout
- All essential controls accessible
- Set logging
- Timer visibility
- Horizontal navigation
- No unexpected scrolling
- Small-screen compatibility
- Keyboard behavior

## Exercise Progression Map

- Opt-in/out
- Exercise relationships
- Branching pathways
- Progression recommendations
- Regression alternatives
- Stable exercise IDs
- Separate personal records
- Workout-plan confirmation
- Backup and restore

## Header Blur

- Correct layer behavior
- Readable text
- Accessible controls
- Scroll handling
- Light/dark compatibility

## Timer Audio

- Countdown cues
- Completion alert
- Background music behavior
- Browser limitations
- Audio enabled/disabled
- Pause/resume
- No duplicate sounds
- Bluetooth compatibility where testable

## Button Animations

- Press feedback
- Focus states
- Loading states
- Rapid repeated taps
- Reduced motion
- Light/dark compatibility
- Mobile performance

## Daily Workout Recommendation

- Day-of-week patterns
- Recurring schedules
- Multiple plans
- Training blocks
- Insufficient history
- Changing routines
- User overrides
- Already completed workouts
- Correct local dates

## Installed App Icon

- Manifest validation
- Correct logo source
- Apple touch icon
- Maskable icons
- Correct asset paths
- Fresh installation
- Existing installation behavior
- No data loss

## Consistency Audit

- Visual alignment
- Component styling
- Theme consistency
- Functional behavior
- Data synchronization
- Navigation
- Mobile responsiveness

## General Regression

Verify:

- Workout logging
- Plan creation
- Workout saving
- Focus Mode
- Rest timer
- Exercise Library
- Progressive overload
- Training blocks
- Muscle Map
- Gains Dashboard
- Weekly Check-In
- Settings
- Data export/import
- Offline functionality
- PWA updates

Do not claim a test passed unless it was actually executed.

Clearly distinguish real-device testing from browser emulation.

---

# PART 15 — REQUIRED IMPLEMENTATION WORKFLOW

Follow this sequence.

## Phase 1 — Repository Audit

Review existing architecture, features, visual components, training algorithms, PWA assets, and tests.

Identify confirmed problems.

## Phase 2 — Technical Investigation

Investigate:

- Focus Mode information hierarchy
- Existing exercise progression logic
- Exercise variation relationships
- Header blur cause
- Mobile audio capabilities
- Button component architecture
- Home-screen workout recommendation logic
- Installed app icon assets
- Cross-application inconsistencies

## Phase 3 — Design Exploration

Create three visual alternatives for:

1. Minimal Focus Mode
2. Exercise Progression Map
3. Button interaction and animation style
4. Home-screen workout recommendation presentation, if meaningful visual changes are required

Include other substantial visual changes discovered during investigation.

Provide actual mockups or interactive prototypes.

## Phase 4 — Design Approval

Present the concepts and professional recommendations.

Allow me to choose, combine, or request modifications.

**Wait for explicit approval before finalizing the visual implementation.**

## Phase 5 — Independent Technical Improvements

Proceed with nonvisual work where possible:

- Progression-map data modeling
- Recommendation logic
- Audio capability investigation
- PWA icon configuration analysis
- Header blur bug diagnosis
- Consistency audit
- Automated tests

## Phase 6 — Approved UI Implementation

Implement the selected:

- Focus Mode design
- Progression Map interface
- Button animation system
- Workout recommendation presentation

Maintain consistency with the approved Gym Bro identity.

## Phase 7 — Functional Integration

Integrate:

- Exercise progression with existing workout plans
- Daily recommendations with schedules
- Timer audio with existing rest settings
- Button feedback with shared components
- Correct icon assets with existing PWA configuration

## Phase 8 — Mobile Performance Audit

Inspect actual rendered screens.

Optimize animations, gestures, layout, audio behavior, and responsiveness.

## Phase 9 — Regression Testing

Execute the applicable tests.

Fix confirmed regressions.

## Phase 10 — Branch Preview

Deploy a safe, separate development preview.

Verify the URL and core functionality.

## Phase 11 — Final Report

Provide implementation details, selected designs, test results, known limitations, and preview access.

Do not merge into main.

---

# PART 16 — FINAL DELIVERABLES

## Before Design Approval

Provide:

1. Three minimalist Focus Mode concepts.
2. Three Exercise Progression Map concepts.
3. Three button animation and styling concepts.
4. Home-screen workout recommendation concepts where relevant.
5. Light and dark mode previews.
6. Actual screenshots or interactive prototypes.
7. Professional design recommendations.
8. A verified design gallery URL where possible.

## After Implementation

Provide:

### 1. Development Branch
Exact branch name.

### 2. Pull Request
Clickable pull request URL, if created.

### 3. Live Preview
Verified working URL.

### 4. Focus Mode
Explain the selected simplifications and functionality preservation.

### 5. Exercise Progression Map
Explain:

- Exercise relationships
- Opt-in behavior
- Recommendation logic
- Progression and regression
- Scientific considerations
- Workout-plan integration

### 6. Header Blur
Identify the cause and explain any correction.

### 7. Rest Timer Audio
Explain:

- Root cause of audio issues
- Implemented solution
- Music ducking or interruption behavior
- Supported platforms
- Fallback behavior

### 8. Buttons
Show the approved interaction style and explain how it was applied consistently.

### 9. Workout Recommendations
Explain the recommendation algorithm, input factors, and fallback behavior.

### 10. Installed App Icon
Show the corrected logo and document the manifest, Apple touch icon, and cache-related changes.

### 11. Consistency Audit
List identified issues and completed fixes.

### 12. Testing
List actual tests and their results.

### 13. Data Preservation
Explain how existing user records were protected.

### 14. Known Limitations
Document unsupported or unverified functionality.

### 15. Merge Status
Confirm nothing has been merged into `main`.

Do not invent preview URLs, screenshots, test results, or completed functionality.

---

# FINAL QUALITY STANDARD

The goal is to make Gym Bro feel like a truly premium mobile fitness application.

**Focus Mode** should be minimal, comfortable, and free of distractions.

**Exercise Progression** should be more intelligent, supporting both traditional progressive overload and optional advancement through exercise variations.

**Progression Map** should provide a clear visual representation of exercise development without overwhelming users.

**Header Blur** should never interfere with readability or functionality.

**Rest Timer** should have clearly audible alerts even when music is playing, wherever the platform supports appropriate audio behavior.

**Buttons** should feel responsive, polished, and consistent throughout the app.

**Workout Recommendations** should adapt naturally to the user's established training schedule and habits.

**App Icon** should display Gym Bro's latest approved branding on installed mobile devices.

**Overall Consistency** should meet professional visual, functional, and technical standards.

## NON-NEGOTIABLE RULES

1. Work exclusively on a separate development branch.
2. Present three visual options before implementing meaningful aesthetic changes.
3. Wait for my explicit design selection.
4. Preserve all existing functionality and historical data.
5. Make exercise-variation progression optional.
6. Never automatically replace workout exercises without confirmation.
7. Use evidence-informed progression principles.
8. Do not promise unsupported control over external music applications.
9. Fix the installed app icon using the existing approved logo.
10. Prioritize mobile responsiveness and performance.
11. Do not introduce paid infrastructure.
12. Provide a working preview wherever technically possible.
13. Do not merge into `main` without my explicit authorization.

**Do not stop when the application merely compiles. Inspect the actual user experience, test real interactions, investigate inconsistencies, and refine the result until Gym Bro feels cohesive, intelligent, and professionally finished.**