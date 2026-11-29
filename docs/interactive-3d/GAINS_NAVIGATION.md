# Gains navigation refinement

The user requests a professional, organized navigation at the top of Gains that fits the page without scrolling. This is an in-place refinement of the existing Aero navigation on the current feature branch; no main merge is authorized.

All seven existing destinations retain their labels and route IDs. The navigation uses one full-width row on wider screens and two aligned rows (four links above three) up to 650 pixels. Selected sections have a quiet blue surface, border and stronger label. Links have a minimum 44-pixel height and wrap text rather than clipping it. Horizontal overflow and the script that scrolled the selected tab are removed.

Preview: 0.10.0 / e96d69d5c348. Production composition remains byte-identical to 0.9.0 / 2be4050f23d5. The previous published anatomy refinement is 04e82e2e713c; its original geometry, grouped selection, minimal gesture camera and data calculations are unchanged.

Verification:

- 387 unit checks pass.
- Actual browser QA covers 28 theme/layout cases: eleven widths from 320 through 1440 pixels in each theme, plus enlarged navigation text at three widths in each theme. Every link fits, with no navigation/page horizontal overflow or clipped text.
- All seven destinations navigate with exactly one current-page marker. Keyboard Tab/Enter works in order. Synthetic saved records, preferences and the active workout remain unchanged.
- All 106 preview and 90 production offline-asset digests verify.
- Actual captures and observations: `artifacts/interactive-3d/gains-navigation/`. Fresh Chromium profiles and synthetic records only; physical iPhone/WebKit are not certified.

The baseline anatomy/workout implementation and upgrade evidence remain in implementation-verification.json. This layout refinement does not change the database schema, updater protocol or storage scopes. Exact source and GitHub Pages publication receipts are maintained in PR #8.
