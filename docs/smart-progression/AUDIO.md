# Rest alerts and external audio

Audit date: December 9, 2026. Baseline: released 0.10.0 on `feature/smart-progression-mobile-refinement`. This work preserves the existing countdown, completion and vibration preferences, shared normal/Focus player, visible timer and saved deadline. There are no new settings or visual controls.

## Confirmed causes and repairs

The released player already handled gesture activation, bounded retry of a current cue, interrupted contexts, individual sound opt-out and short Audio Session leases. Those repairs remain in place. Four additional defects were reproduced with failing regression tests:

1. **Extending rest could suppress the later countdown.** Adding 15 seconds preserves the timer ID; the player retained the seconds already heard and suppressed them at the extended deadline. An increase in remaining seconds now rearms that deadline's countdown. Pause/resume and ordinary repainting retain deduplication.
2. **Rapid adjustments could overlap sounds.** An active cue survived even when an adjustment moved the timer to a different second. The player now stops an obsolete voice before scheduling the current one, including when time is added during a cue.
3. **A stale resume refusal could override a successful retry.** An older automatic resume promise could report audio as blocked after a newer gesture had resumed it. Only the current resume attempt can update that result.
4. **Cached-page navigation depended entirely on visibility events.** An alert and its temporary session could survive a `pagehide` without a matching visibility event. The player now silences and samples the hidden state on `pagehide`, suppresses cues while the page is away, and resamples on `pageshow` without replaying an expiry from that interval.

These cases explain specific missed/repeated cues. They do not establish the cause of the user's physical-device difficulty hearing alerts over music.

## Playback and lifecycle

Existing trusted workout/rest/settings pointer and keyboard gestures arm one reusable Web Audio context. Touch has both pointer-down and pointer-up activation opportunities. A one-frame silent buffer primes the context once; it creates no continuing background sound. A subsequent real gesture may retry a context even if an automatic resume remains pending.

The timer's persisted deadline determines its state. Sampling emits only the current final-five second, then one two-attack completion; it never plays a queue of missed countdown seconds. A cue awaiting context recovery must still belong to the current timer and current second. A completion retry is bounded to 750 ms after its tracked completion event. Interruption, pause, skip/dismissal, reset, hidden state and stop cancel obsolete sounds. Disabling one sound cancels that sound independently. Completion survives ordinary autosave/repaint ticks.

The existing envelopes remain 140 ms for countdown and 580 ms for the distinct completion. Native OfflineAudioContext rendering confirms nonzero PCM and silence after each cue. This is signal evidence, not a physical loudness measurement. Vibration remains independently gated by its saved preference, the existing haptics setting and browser capability; it fires once per observed completion.

## Audio Session decision

Keep the existing feature-detected `navigator.audioSession.type = 'transient'` hint for each short cue. It fits notification sounds and may allow platform ducking. The lease begins immediately before playback and restores the previous type on natural completion or cancellation, only while the type is still the value this player set. Another component's later type change is preserved. Unsupported getters/setters fall back to ordinary Web Audio. Repaints do not reacquire the session, and no oscillator or transient lease remains active through the workout/rest interval.

The [W3C Audio Session draft](https://w3c.github.io/audio-session/#audio-session-types) describes `transient` as playing over persistent audio with possible ducking, and `transient-solo` as exclusive audio with platform-managed pause/mute and resumption. Exclusive interruption remains disabled: external-player resumption cannot be verified here, and it would change the current behavior. Neither mode gives Gym Bro an API to set Spotify or Apple Music volume or issue playback commands to those apps.

HTML audio is not a general solution to this limitation. It still has autoplay/platform restrictions, and the draft assigns HTMLMediaElement the `playback` default type, which can interrupt other playback. Web Audio's default type is `ambient`; the chosen short `transient` hint expresses the intended notification behavior without adding a second audio engine or continuous silent media.

Sources were retrieved through the read-only GitHub connector on the audit date:

- [W3C draft source](https://github.com/w3c/audio-session/blob/main/index.bs), retrieved blob `23ba64ac0baf1d4889d5a3f32990a87f19ce2811`: type semantics and Web Audio/HTML media integration. The draft distinguishes API intent from user-agent policy.
- [MDN browser compatibility data](https://github.com/mdn/browser-compat-data/blob/main/api/AudioSession.json), retrieved blob `937331e6257a3306ee5142cae77dbc8b3b56c542`: experimental API; `type` is listed for Safari/iOS 16.4+, absent in Chrome/Android, and Firefox preview only. Safari's session `state` and `statechange` are separately listed as unsupported, so the player relies on AudioContext state changes rather than assuming those session events exist.

## Actual support and verification

| Environment / behavior | Evidence and limits |
| --- | --- |
| Chromium 155, this Linux test environment | Native AudioContext scheduling, trusted touch unlock, suspension/resumption and OfflineAudioContext PCM tested. Native `navigator.audioSession` is absent, so this browser uses ordinary in-app audio without a ducking request. |
| Safari/iOS, including an installed iPhone PWA | MDN lists Audio Session `type` support from 16.4. The code feature-detects and tolerates failures. Physical playback, silent-mode behavior, session restoration, music ducking and installed-PWA lifecycle remain unverified. |
| Android Chrome / installed Android PWA | MDN lists no Audio Session support. In-app Web Audio is the fallback where permitted. No physical Android or installed-PWA test was performed. |
| Firefox | Compatibility data lists preview support, not a verified stable deployment target. Runtime feature detection remains authoritative. |
| Short session restoration | Fake capability fixtures test natural completion, cancellation, external ownership changes and throwing access. These are application lifecycle tests; they do not certify OS audio focus. |
| Background / locked phone | Simulated visibility and cached-page transitions test cancellation and no replay. Hidden-page sound delivery is intentionally suppressed; OS background execution is not guaranteed. |
| Spotify, Apple Music, other external players | Actual ducking, pause and resumption are unverified. There is no direct external-volume/playback control. |
| Bluetooth, headphones, phone speakers, vibration hardware | No physical-device output or routing tests were possible. Vibration dispatch gates are tested as code behavior only. |

When audio is unavailable or another app remains loud, the existing visual completion state remains available. Raising the phone's media volume, changing its mute/output route or using another music app is outside this code's control. The app makes no promise that background music will be lowered.

## Executed checks

- `node --test tests/interactive-3d-audio.test.mjs tests/workout-interactions.test.mjs tests/rest-clock.test.mjs tests/rest-controller.test.mjs`: **42 passed**, including 19 audio lifecycle checks. All four repaired paths failed before the corresponding source fix.
- `node tests/browser-interactive-3d-audio.mjs`: **6 passed** with native Web Audio, actual PCM rendering, trusted normal/Focus touch activation, all five countdown cues and one completion, autosave continuity, suspension recovery and opt-out. Fresh results copied to `artifacts/smart-progression/audio/retained-suite-results.json`; historical screenshots remain unchanged.
- `node tests/browser-smart-progression-audio.mjs`: **4 passed**. Evidence: `artifacts/smart-progression/audio/results.json`. The suite exercises a real trusted +15-second app adjustment, later one-shot completion and saved-record preservation; isolated rapid-adjustment and cached-page checks use deterministic deadline sampling with native oscillators and simulated page events.

Browser instrumentation wraps native oscillator methods to observe scheduling and cancellation; playback still uses real browser contexts. Test journals are synthetic. No physical music/phone certification is implied by these results.
