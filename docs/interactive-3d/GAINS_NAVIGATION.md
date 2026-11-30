# Gains navigation — liquid glass

The user rejected the initial boxed navigation as insufficiently clean and modern, and explicitly requested liquid glass here. This revision extends the existing Aero glass material to the top Gains navigation, rather than changing the app identity. All seven destinations retain their labels and route IDs and stay visible without scrolling.

The rail uses the shared lightly frosted surface (4px/light, 5px/dark), localized reflective rim and restrained shadow. Links use cleaner spacing and no individual boxes. A soft floating selection pill replaces the blue rectangular selected tab. Actual touch moves the specular light and compresses/releases only the glass surface; the labels and page layout stay fixed. The selection moves smoothly through both mobile rows over 360ms. Its selection and press history are independent of the main and exercise rails.

The layout retains four aligned links above three on phones and a single row above 650 pixels, with at least 44px touch height and wrapping text. Reduced Motion suppresses animation. Reduced Transparency uses the opaque theme surface, and browsers without backdrop filtering retain a readable fallback. Chrome on iOS uses the existing fluid CSS interaction path; the proprietary native Apple renderer is not claimed.

Preview: 0.10.0 / 712d4f21afad. Production composition remains byte-identical to 0.9.0 / 2be4050f23d5. The grouped anatomy, minimal gesture camera, approved workout interfaces, database schema and journal scopes remain intact. The user authorized the main release on November 30, 2026; see RELEASE.md.

Verification:

- 387 unit checks pass.
- `tests/browser-gains-navigation.mjs` passes 12 browser groups across Chromium lens and Chrome-iOS-UA CSS paths. Each path checks eleven widths in both themes and enlarged text at three widths in both themes: 56 layout/theme cases in total. Every link fits without clipping or horizontal scrolling, and the floating selection aligns at every size.
- Native touch verifies moving light, surface compression/release and two-axis selection through a real app redraw. All seven routes and keyboard Tab/Enter work with one selected section.
- Reduced Motion and Reduced Transparency work. Main/exercise selection alignment remains independent, and the installed glass navigation reloads offline. Synthetic journal, preferences and active draft stay unchanged.
- All 106 preview and 90 production offline-asset digests verify.
- Current captures and observations: `artifacts/interactive-3d/gains-navigation-glass/`. The preceding solid layout captures under `gains-navigation/` are historical.

All browser profiles and records are synthetic. The iOS user agent checks compatibility branching in Chromium; physical iPhone/WebKit rendering and hardware remain unverified. The shared runtime already supplies optics, animations, accessibility preferences and lifecycle cleanup; this revision adds the tracking rail and a separate two-axis selection path.

Reproduce with `npm run build:review`, `npm test` and `node tests/browser-gains-navigation.mjs`. Baseline anatomy/workout and explicit-upgrade evidence remain in implementation-verification.json. Exact source and GitHub Pages publication receipts are maintained in PR #8.
