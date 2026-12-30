# Installed icon correction

The authoritative identity is **Identity D — Aperture**, explicitly approved on November 25, 2026. The source files are [light](../mobile-polish/review/logos/d-light.svg) and [dark](../mobile-polish/review/logos/d-dark.svg). Their original blue/graphite palette, gradients, paths, 96 × 96 viewBox and proportions remain unchanged. There is no new logo or green alternative.

![Approved light and dark icons under synthetic platform masks](../../artifacts/smart-progression/icons/icons-light-dark.png)

This proof sheet shows browser-rendered assets and simulated masks, not actual Android/iOS Home Screen screenshots.

## Findings and correction

- Historical release `234c6f1` / 0.8.0 really used a green dumbbell in `public/icon.svg`, `icon-192.png` and `icon-512.png`. Its installed metadata referenced those stable URLs. The approved 0.9 identity integration (`3038489`) replaced the assets and references with Aperture. Released 0.10.0 already contains the approved Aperture geometry and palette. No active 0.10 manifest or HTML reference to a green asset was found.
- The existing Apple touch reference selected a transparent 192 px PNG. There was no dedicated opaque 180 × 180 Apple icon. It now references the versioned opaque Apple asset with an explicit `sizes="180x180"`.
- The existing transparent rounded tile PNG was advertised as `any maskable`. Standard icons and adaptive-mask icons now have separate entries and backgrounds. The new maskable canvas is opaque edge to edge, in the existing approved tile color. All original logo paths retain their coordinates. Meaningful foreground pixels fit inside the central safe circle of radius 40% of the image width, so the Aperture symbol survives circle/squircle masks.
- The synchronous appearance script previously ran before the favicon and Apple link elements existed. Initial theme resolution could update the earlier manifest node but could not update those later icon nodes. The icon metadata now precedes the script. Browser QA blocks application rendering to prove a saved light preference sets every head icon correctly during initial initialization.
- The old URLs did not identify an artwork revision. New install metadata uses `v2` filenames for both manifests and every icon. Existing manifest/notification aliases remain compatible and contain the same approved artwork. Changing the manifest URL preserves `id`, `start_url` and `scope` as `./`; production and `/preview/` continue to resolve to distinct application identities.

The specific icon cached in the user's phone cannot be inspected from this environment. These are confirmed source/configuration faults and cache risks, not a claim that a particular OS cache is the proven sole cause. Existing shortcut artwork may remain after the app shell updates; a deployed asset correction does not guarantee an immediate OS Home Screen refresh.

## Assets and update behavior

Each light/dark set has these generated files:

| Purpose | File pattern | Size/treatment |
| --- | --- | --- |
| Browser favicon | `aperture-{theme}-v2.svg`, `…-favicon-16.png`, `…-favicon-32.png` | Approved original, transparent outer margin |
| Standard PWA | `aperture-{theme}-v2-{192,512}.png` | Original artwork and transparent margin; `purpose: any` |
| Android adaptive mask | `aperture-{theme}-v2-maskable-{192,512}.png` | Opaque approved tile background; `purpose: maskable` |
| Apple touch icon | `aperture-{theme}-v2-apple-180.png` | Opaque approved tile background, without pre-applying an OS mask |
| Manifest | `manifest-aperture-v2.webmanifest`, `manifest-aperture-light-v2.webmanifest` | Same installation identity per deployment directory |

Only the outer canvas treatment differs for Apple/adaptive masks. The approved symbol itself is not scaled or recolored. The existing rounded tile remains in the source; its matching full-canvas background lets the platform provide its own outside mask.

The build enumerates all public assets, includes their SHA-256 digests in `version.json` and precaches them in the existing scope-specific worker. Versioned filenames avoid query-string cache misses when offline. The new assets participate in the existing complete-release verification and **explicit Update** flow. Preview builds rebrand all copied manifests to “Gym Bro Preview” / “GB Preview”. These changes do not activate waiting workers, force a reload, reinstall an app, delete a cache, reset a database or clear local storage. OS icon updates remain outside the application's direct control.

Unversioned `aperture-{theme}.svg`, `icon.svg`, `icon-{192,512}.png` and themed PNG aliases remain for existing in-app branding, notifications and historical review links. They all contain approved Aperture artwork. The generator does not edit the authoritative review SVGs.

## Reproduction and executed verification

Run from the repository root:

```sh
node scripts/build-aperture-icons.mjs
node scripts/build-aperture-icons.mjs --check
node --test tests/smart-icons.test.mjs tests/mobile-polish-identity.test.mjs
node --test tests/smart-icons.test.mjs tests/mobile-polish-identity.test.mjs tests/refinement.test.mjs
node tests/browser-smart-icons.mjs
```

Generation uses the repository's Chromium renderer at 1× scale and exact output dimensions. `--check` renders again and requires byte-identical committed output, without writing public files. `public/aperture-icons-v2.json` records authoritative source hashes and every generated asset/manifest hash. Raster output is deterministic with the same Chromium rendering version; a future Chromium rasterization change must be reviewed deliberately instead of silently accepting a new logo rendering.

Executed on December 9, 2026:

- Regeneration check: **32 generated assets/manifests matched byte for byte**.
- Focused unit tests: **6 passed**. They check approved-source identity, hashes, standard/maskable purposes, dimensions, alpha/opacity, original opaque pixel coordinates/colors, mask-safe foreground, Pages-relative paths and theme metadata.
- Adjacent appearance/refinement regression run: **69 passed**, including the six focused icon cases and imported existing engine/refinement cases.
- Browser test: **passed**. Fresh-profile Chromium parsed the production and preview manifests without errors at `/GymBro2.0/` and `/GymBro2.0/preview/`. Initial light favicon/Apple/manifest metadata was checked before the app module could render. Both real app workers cached the digest-verified icon assets with correct MIME types. Both deployment scopes restarted offline with their own synthetic journals, active workouts and private image bytes intact. Appearance switching caused no navigation. The light/dark mask proof sheet was captured and visually inspected.
- Evidence: [browser results](../../artifacts/smart-progression/icons/results.json) and [proof sheet](../../artifacts/smart-progression/icons/icons-light-dark.png).

Physical fresh Android installation, physical iPhone Add to Home Screen, Bluetooth/launcher integration and an already installed OS shortcut's icon-refresh schedule were **not tested**. Chromium metadata parsing, simulated masks and service-worker startup are separate from real-device installation certification. A live deployed build also needs its own URL verification before claiming it is published.

## Safe phone verification

1. Open the intended deployment. Production and the preview have separate journals and installation identities; a preview shortcut should remain labelled “Gym Bro Preview”.
2. Use the application's existing explicit update flow when ready. Confirm the installed build in Settings and verify the journal is present. Updating the app does not guarantee immediate shortcut-artwork replacement.
3. Before any shortcut/app removal, export a complete backup using Settings, save the file outside the installed app and verify that it includes the expected records and media. Keep the existing installation until the backup can be restored safely. If a backup cannot be verified, retain the installed app and accept the older icon for now.
4. On a spare/test phone or after a verified recoverable backup, test a fresh install from the intended current URL: Android install UI or iPhone Safari → Share → Add to Home Screen. Inspect the installed icon and launch destination. Do not assume that changing the app's theme will recolor an existing OS shortcut.
5. If the OS continues to retain the old icon and replacing the shortcut becomes necessary, treat removal/reinstallation as a potentially storage-affecting operation. Confirm the backup first, follow the platform's distinction between a shortcut and an installed app, and verify/restore the journal after launch. The app never initiates this action automatically.

Do **not** use Clear Site Data, delete browser storage, reset IndexedDB, clear all caches or uninstall before making and verifying a complete backup merely to force an icon refresh.
