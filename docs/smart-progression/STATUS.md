# Smart progression — ready for design selection

Prepared December 11, 2026. Branch: `feature/smart-progression-mobile-refinement`, based on released main `5bb99b1f76896256b080a302c0be532feb2d76b9` / 0.10.0. Main has not changed or been merged. Current candidate preview: **0.11.0 / `eb6f343104a8`**. Composed production root remains **0.10.0 / `f9a1b49abb18`**, byte-identical to main.

## Review

Twelve interactive concepts: three each for Focus, optional progression maps, buttons and daily recommendations, in paired light/dark themes. [Open the private design review](https://gym-bro-design-review.jesse03sousa.chatgpt.site/smart-progression-review.html). Publication receipts and the draft PR link are maintained in the PR description. This link is handed off only after a successful native deployment receipt.

Recommended: **Focus A · Map B · Buttons A · Today B**. [Design reasoning and actual captures](DESIGN_NOTES.md) explain each alternative and tradeoff. Final visual integration waits for the user's explicit selections, as required in [BRIEF.md](BRIEF.md). Shortlisting in the gallery is not approval. The gallery uses fictional in-memory journals and writes no storage.

## Completed independent work

- [Audio](AUDIO.md): four reproduced countdown/resume/navigation defects repaired. Existing normal/Focus player and settings retained. Short feature-detected transient sessions remain a hint, with ordinary Web Audio fallback; external music control is not promised.
- [Icons](ICONS.md): existing approved Aperture / Identity D artwork retained, versioned standard/Apple/maskable/favicon assets and corrected metadata/theme initialization. Physical installed-shortcut refresh remains OS-controlled.
- [Variation logic](VARIATION.md): branched relationships on stable existing IDs, separate histories, conservative opt-in suggestions and explicit reviewed-plan replacement. Pure engine prepared; new app interface is not integrated.
- [Daily logic](DAILY.md): local deterministic draft/selection/schedule/block/habit/rotation/fallback order, completion/rest guards and explainable evidence. Pure engine prepared; released home presentation remains unchanged.
- [Compatibility](DATA_SAFETY.md): additive inert preferences, existing schema/backup formats, no record rewriting or storage resets. Real archived-release update and backup/photo checks passed.
- [Consistency](AUDIT.md): stable plan IDs replace incorrect name-only calendar completion. Ambiguous legacy occurrence keys are not automatically linked; structural key migration is deferred. [Header investigation](HEADER_BLUR.md) reproduced no persistent foreground blur, so approved header appearance was retained.
- Self-contained gallery dependency bundle fixes a reproduced mixed-module failure under the old installed app worker. The old app remains usable without installing the new preview to view the review.

## Executed validation

- Full project unit suite: **490 passed**, zero failed. Backend: **9 passed**, zero failed.
- New gallery: **9 groups passed**, including 96 paired-theme viewport/height combinations; all Focus states; actual touch/mouse/keyboard interactions; confirmation and accessibility-media behavior; daily scenarios A–H plus rest; 32 actual captures; zero storage writes and runtime exceptions.
- Existing app consistency: **9 groups passed** across 176 route layouts, 160 header/Focus states and eight dialog states, both themes.
- Archived 0.10 → exact 0.11 preview update: **9 groups passed**, including explicit update, preserved records/draft/preferences/photos, first offline anatomy/icons, photo-inclusive backups and unchanged offline production.
- Gallery under an old installed 0.10 worker and direct HTML entry: **5 groups passed**, without app update or journal changes.
- Audio: **42 targeted unit checks**, **6 retained native-browser groups**, **4 new native-browser groups** passed. Icon generation: **32 assets/manifests** reproduced byte-for-byte; browser metadata/offline checks retained in ICONS.md.
- Pure review-runtime dependency/digest check passed. Final review composition verifies every stable production file byte-for-byte. CI repeats units/backend/runtime and composition without publishing to GitHub Pages.

All records and screenshots are synthetic. Browser evidence uses Chromium with mobile viewport/touch/media emulation and real IndexedDB, service workers, Web Audio and WebGL. Physical iOS/Android, WebKit, real mobile keyboards, music ducking/Bluetooth and OS Home Screen caching are not certified. No new UI selection, final UI integration or main merge is claimed.
