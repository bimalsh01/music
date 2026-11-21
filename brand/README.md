# WowGuitar.com — Logo Kit

Brand assets for wowguitar.com. Mark = two beamed music notes with guitar details (frets + tuning pegs on the blue stem, soundhole in the blue note head, three strings being strummed by a yellow pick, sound waves).

## Folder map

| Folder | What's inside | Use it for |
|---|---|---|
| `svg/` | `mark-on-dark.svg`, `mark-on-light.svg`, `app-icon-black.svg`, `app-icon-navy.svg`, `favicon.svg` | Inline in the site header, favicon, PWA icons |
| `png/` | Full logo (dark/light, with and without background, 2x), `app-icon-512.png`, `app-icon-navy-512.png`, `apple-touch-icon-180.png`, `favicon-32.png`, `favicon-16.png`, `icons-sheet.png` | Social, OG images, manifest, quick previews |
| `html/` | Standalone HTML of the full lockup (wordmark is live text) | Reference for rebuilding the header logo in code |
| `source/` | Original Design canvas files (`.dc.html` + `canvas.json`) | Editable source |

## Brand tokens

| Token | Hex | Role |
|---|---|---|
| `--wg-bg` | `#0B0D0C` | Site background (dark) |
| `--wg-text` | `#F2F3F0` | Main text on dark |
| `--wg-mint` | `#80F98F` | Brand green (dark theme accent) |
| `--wg-green-deep` | `#15803D` | Brand green on light backgrounds |
| `--wg-light-bg` | `#F5F7F4` | Light theme background |
| `--wg-muted` | `#A3A8A4` / `#5B615D` | ".com" on dark / light |
| Mark coral | `#F0505A` | Left note |
| Mark blue | `#2F9BE0` / `#34B5E5` | Right note head / stem |
| Mark yellow | `#F5C842` | Pick, pegs, beam start |
| Mark beam end | `#8FE39A` | Beam gradient end |
| App icon navy | `#0E1A2B` | Alt app icon background |

**Font:** Bricolage Grotesque (Google Fonts), weights 800 (Wow, Guitar) and 500 (.com).
`https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,500;12..96,800&display=swap`

## Wordmark construction

- "W" + custom soundhole "o" (SVG: thick ring + dotted rosette + 3 strings) + "w" — weight 800, text color.
- "Guitar" — weight 800, brand green, with a wavy "plucked string" SVG underline (optional CSS vibrate animation `wg-pluck`, see `html/logo-dark.html`).
- ".com" — weight 500, ~52% size, muted grey; the dot is a tiny green guitar pick.
- Letter-spacing `-0.035em`, mark-to-text gap ≈ 0.25em.

## Implementation notes for the site

1. Replace the current header logo (green circle + "WowGuitar") with `svg/mark-on-dark.svg` inline + the wordmark as text, so it matches the existing heavy grotesk headline style. For the light theme, swap to `mark-on-light.svg` and `--wg-green-deep`.
2. At header size (~32–40px tall), drop ".com" and the wavy underline; keep the mark + "WowGuitar".
3. Favicons: `favicon.svg` (modern browsers), `favicon-32.png`, `favicon-16.png`; `apple-touch-icon-180.png`; manifest icon `app-icon-512.png`.
4. Below ~48px the full mark gets busy — use `favicon.svg` (simplified notes) instead.
5. Accessibility: give the inline mark `role="img" aria-label="WowGuitar"`; respect `prefers-reduced-motion` if enabling the string vibration.
