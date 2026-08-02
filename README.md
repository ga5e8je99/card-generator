# FXENGIN Employee Card Generator

A production-ready Employee ID Card Generator built with plain HTML5, CSS3, and
vanilla JavaScript (ES6). It uses your supplied front/back card artwork as the
exact background — only the Employee ID, Name, Job Title, Issue Date, Expiry
Date, and QR Code are overlaid dynamically.

## Running it

This is a static site — no build step, no framework, no server-side code.

1. Open `index.html` directly in a browser, **or**
2. Serve the folder locally for the smoothest experience (recommended, so
   relative asset paths and clipboard/export APIs behave consistently):

   ```bash
   npx serve .
   # or
   python3 -m http.server 8080
   ```

3. Visit the served URL (e.g. `http://localhost:8080`).

An internet connection is required on first load to fetch three small
third‑party libraries from CDN (QR generation, PNG/JPG/PDF rasterization,
and the Rajdhani/Orbitron/JetBrains Mono webfonts). Everything else — all
markup, styles, and logic — is local to this folder.

## Project structure

```
/assets
  /images        → front-card.png, back-card.png (your supplied artwork, untouched)
/css
  style.css      → design tokens, glassmorphism UI, 3D flip card, overlay calibration
/js
  script.js      → live preview, QR generation/upload, flip logic, exports
index.html
```

## Features

- **Live preview** — every keystroke updates the card instantly, no button needed.
- **Auto 3D flip** — focusing a front field (ID / Name / Title) shows the front;
  focusing a back field (Issue Date / Expiry Date / QR upload) flips to the back.
  Manual **Show Front / Show Back** buttons trigger the same animation.
- **QR code** — auto-generated from the Employee ID, or drag-and-drop / click to
  upload a custom QR image. One click reverts to the auto-generated code.
- **Export** — PNG, JPG, SVG, and PDF, rendered at the artwork's native
  resolution (not the on-screen preview size) so exports stay crisp. Exports
  capture whichever face (front/back) is currently showing.
- **Keyboard shortcuts** — `Ctrl/Cmd+S` export PNG, `Ctrl/Cmd+E` export PDF,
  `Ctrl/Cmd+R` reset the form.
- **Toast notifications** and a loading indicator during export.

## Calibrating overlay text

Overlay text position, size, and color are controlled entirely in
`css/style.css` under `/* Front overlay fields */` and `/* Back overlay
fields */`. Positions are expressed as a `top` / `left` percentage of the
card box, and font sizes use `cqw` (percent of the card's own width) so
everything scales together as the card resizes. Each value was calibrated
against the exact pixel geometry of the supplied artwork — if you swap in new
artwork, re-measure the label positions and adjust these values to match.
