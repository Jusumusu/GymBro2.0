# Rest audio investigation and technical repair

The existing deadline-based rest timer, its saved preferences, the shared normal/Focus player and the visual timer stay authoritative. This change does not create a second timer, change saved data, enable sound for a user who opted out, or apply an unapproved completion layout.

## Confirmed failure paths

- The player marked a countdown/completion event as consumed even when the context was still suspended and `resume()` had not resolved. The current cue then disappeared. A bounded pending cue now retries only while its exact second is still current, or within 750 ms of an observed completion. It never replays a historical countdown or a background-expired completion.
- An outstanding automatic resume could prevent another resume attempt from a real user gesture. Real gestures may retry the existing context independently of that pending request.
- Context activation was restricted to a small action-click whitelist. Touching a normal weight/reps input did not recover interrupted audio. The player now listens to trusted, scoped workout pointer and keyboard gestures. Actual Chromium testing confirmed that touch needs the pointer-up activation opportunity; mouse pointer-down and keyboard activation are also covered. Synthetic events do not unlock sound.
- Any journal commit during the completed phase called `tick()` and immediately silenced the active completion cue. Completion now survives repaint/autosave ticks; pause, skip, dismissal, hiding, interruption and relevant sound-preference changes still cancel immediately.
- Interrupted contexts had no state listener. The player now drops suspended cue tails, observes state changes, retries on return where the browser permits it, and offers the next trusted gesture another recovery attempt. It does not attempt to play a backlog after a suspended page returns.

A one-frame silent PCM source is primed during user activation in addition to `resume()`. It does not produce an audible sound or leave an oscillator active through the rest period. The bounded 140 ms countdown cue and 580 ms completion cue use a click-free gain envelope; completion has two distinct attacks. Actual PCM rendering measures nonzero output and silence after the cue. It does not establish physical speaker loudness.

## Background music investigation

The [W3C Audio Session draft](https://www.w3.org/TR/audio-session/) distinguishes notification-style `transient` audio from exclusive `transient-solo` audio. The implementation feature-detects `navigator.audioSession` and requests `transient` only while a cue is playing, restoring the prior type on natural completion or cancellation. Unsupported or throwing implementations fall back to ordinary Web Audio. The player does not keep an exclusive session active during the rest interval.

The exclusive alternative was evaluated but is not enabled: this environment cannot verify that a target phone and its external music app resume correctly. `transient` is a platform hint that may permit ducking; actual Spotify, Apple Music, YouTube Music ducking/pausing/resumption is **not verified**. Gym Bro has no API here to control those apps and requests no new account, microphone or media permissions.

The [WebKit interrupted-context report](https://bugs.webkit.org/show_bug.cgi?id=273511) documents a relevant platform failure class. It supports treating context readiness as runtime state, rather than assuming that a context created earlier remains audible. It does not prove that this user's specific device hits that browser issue.

## Executed verification

- `node --test tests/interactive-3d-audio.test.mjs tests/workout-interactions.test.mjs`: 11 new lifecycle regression checks and 13 retained workout interaction checks. These include async context recovery, current-cue time limits, interruption, cancellation, individual preference muting, session restoration, opt-out, cleanup, permission refusal, five-second countdown deduplication and final-workout rest behavior.
- `node tests/browser-interactive-3d-audio.mjs`: six actual Chromium checks using native Web Audio. The suite renders countdown/completion PCM with `OfflineAudioContext`, activates `AudioContext` with trusted touch on existing normal and Focus inputs, observes all five scheduled countdown cues and one full completion cue, verifies unchanged saved drafts, tests completion during intervening ticks, recovers a real suspended context, and checks opt-out in both modes. Transparent oscillator wrappers record scheduling while playback still uses native contexts.
- Evidence: `artifacts/interactive-3d/audio/results.json`, with actual normal/Focus completion captures. All records are synthetic.

Physical iPhone/WebKit, Android, hardware speaker output, OS background scheduling, vibration and external music behavior were not tested. Muted device output, OS audio interruptions and suspended background PWAs remain platform limits. Existing visible completion feedback remains available independently of audio; the larger dismissal alternatives remain in the design review pending the user's selection.
