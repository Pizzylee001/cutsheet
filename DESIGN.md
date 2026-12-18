---
name: CutSheet Design System
version: "1.0.0"
surfaceMode: Operate
dials:
  variance: 6
  motion: 5
  density: 6
  energy: 2
  rhythm: 3
  antislopMotion: 2
tokens:
  color:
    bgCanvas: "#F2F4F2"
    bgCanvasWash: "#F8FAF8"
    bgCanvasDeep: "#E7ECE8"
    bgSurface: "#FFFFFF"
    bgSunken: "#E4EAE6"
    inkPrimary: "#0F241D"
    inkSecondary: "#3B524A"
    inkMuted: "#516960"
    borderRule: "#C3CEC8"
    borderStrong: "#0F241D"
    accentPrimary: "#0C6B4E"
    accentHover: "#08543D"
    accentSoft: "#DCF0E8"
    onAccent: "#F7FAF8"
    statusQueuedText: "#8A4F00"
    statusQueuedBg: "#FEF3DC"
    statusQueuedBorder: "#E5B869"
    statusErrorText: "#B42318"
    statusErrorBg: "#FEECEB"
    statusErrorBorder: "#F0A49E"
  typography:
    display:
      fontFamily: "'Archivo Black', sans-serif"
      fontWeight: 400
      letterSpacing: "-0.025em"
      lineHeight: 1.06
    body:
      fontFamily: "'Plus Jakarta Sans', sans-serif"
      fontWeight: 400
      fontSize: "16px"
      lineHeight: 1.55
    mono:
      fontFamily: "'Roboto Mono', monospace"
      fontWeight: 400
      fontSize: "13px"
      lineHeight: 1.45
  radius:
    structural: "4px"
    inner: "2px"
    pill: "9999px"
  spacing:
    unit: "4px"
    sectionGap: "48px"
    containerMax: "1200px"
  elevation:
    workbench: "none"
    artifact: "0 12px 28px -14px rgba(15, 36, 29, 0.16), 0 2px 6px -2px rgba(15, 36, 29, 0.08)"
  motion:
    easeOut: "cubic-bezier(0.23, 1, 0.32, 1)"
    easeInOut: "cubic-bezier(0.77, 0, 0.175, 1)"
    pressMs: 120
    uiMs: 220
    entranceMs: 280
    staggerMs: 40
---

# CutSheet Design Document (`DESIGN.md`)

## 1. Visual Theme and Atmosphere

**Design Read:** Reading this as an operational studio licensing and royalty settlement workbench for independent music producers, beatmakers, and digital asset collectives, in a Forest and Bone Pressing-House Ledger visual language, dial ENERGY 2 / RHYTHM 3 / MOTION 2 (VARIANCE 6 / MOTION 5 / DENSITY 6).

- **Surface mode:** Operate (scanability, cryptographic verification, integer-Shannon math clarity, and fast checkout outrank decorative showcase effects).
- **Subject grounding:** Modeled after a physical studio cutting-lathe job sheet and split-sheet ledger. High-contrast archival mineral paper, ruled columns, recessed metering troughs for 10,000-BPS split bars and Web Audio previews, and crisp lifted financial artifacts (Fiber invoices and printable license certificates).
- **Explicit anti-references rejected:** No dark full-width SaaS dashboard shell with repeated large rounded cards, no warm cream `#F4F1EA` + terracotta + serif cluster, no near-black + acid green/vermilion cluster, no Inter or Space Grotesk defaults, no purple/indigo gradients, no kickers/eyebrows above headings, and no flat single-fill backgrounds.
- **Background treatment (compulsory):** Layered mineral-paper studio field combining a directional radial studio wash (`radial-gradient(110% 80% at 8% 0%, #F8FAF8 0%, #F2F4F2 52%, #E7ECE8 100%)`) with an inline SVG fine archival paper-grain texture overlay at 3% opacity. Job: gives the daylight operational workbench physical sheet depth without competing with dense tabular figures or cryptographic hashes.

## 2. Color Palette and Roles

Source: `01-ui-ux-design.md` Premium Palette Rule (forest + bone alternative, avoiding banned cream/dark-tech defaults) and `08-anti-slop-filter.md` R-25 (WCAG AA >= 4.5:1) and R-29 (max 2-3 core colors + 1 accent).

| Semantic Token | Hex | Functional Role | Contrast Verified |
|---|---|---|---|
| `--bg-canvas` | `#F2F4F2` | Base mineral-paper workbench ground | Base |
| `--bg-surface` | `#FFFFFF` | Active form sheets, invoice checkout sheet, printable certificate | Base |
| `--bg-sunken` | `#E4EAE6` | Recessed metering troughs, 10,000-BPS split tracks, audio preview deck | Base |
| `--ink-primary` | `#0F241D` | Primary headings, body copy, table figures, structural 2px baselines | 14.8:1 on canvas, 16.5:1 on white |
| `--ink-secondary` | `#3B524A` | Supporting labels, metadata, helper copy | 7.6:1 on canvas, 8.4:1 on white |
| `--ink-muted` | `#516960` | Column headers, timestamps, disabled descriptors | 5.4:1 on canvas, 6.0:1 on white |
| `--border-rule` | `#C3CEC8` | 1px ledger hairlines, row dividers, input boundaries | Non-text structure |
| `--accent-primary` | `#0C6B4E` | Single brand accent: primary actions, active route bar, settled payout state | 6.1:1 with `#F7FAF8` text |
| `--accent-hover` | `#08543D` | Hover/active state for primary actions | 8.5:1 with `#F7FAF8` text |
| `--accent-soft` | `#DCF0E8` | Settled pill fill, active route tint | 8.9:1 with `#0F241D` text |
| `--status-queued-text` | `#8A4F00` | Offline collaborator queued state text (always paired with icon + label) | 5.9:1 on `#FEF3DC` |
| `--status-error-text` | `#B42318` | Invalid BPS sum, RPC unreachable, failed payment leg | 6.1:1 on `#FEECEB` |

Color lock: Studio Emerald (`#0C6B4E`) is the sole brand accent across all 5 routes. Semantic amber and crimson appear strictly for operational payout/validation states and never for decoration.

## 3. Typography Rules

Source: `01-ui-ux-design.md` Typography Catalog (`Archivo` / `Archivo Black` from Minimalist Portfolio, `Plus Jakarta Sans` from Friendly SaaS, `Roboto Mono` from Science/Tech strictly for data and cryptographic hashes).

- **Production font loading:** Self-hosted `@font-face` rules bundled in `public/fonts/` (`ArchivoBlack-Regular.ttf`, `PlusJakartaSans[wght].ttf`, `RobotoMono-Regular.ttf`) with `font-display: swap`. Never load fonts from a runtime external `<link>` tag.
- **Rules:** `text-wrap: balance` on headings, `text-wrap: pretty` on body copy, `-webkit-font-smoothing: antialiased` on root, `font-variant-numeric: tabular-nums` on every CKB/Shannon/BPS/timestamp figure, `overflow-wrap: anywhere` on payment hashes and node pubkeys. Zero kickers or eyebrows above headings.

| Role | Family | Size (Desktop / Mobile) | Weight | Line Height | Tracking | Usage |
|---|---|---|---|---|---|---|
| Display H1 | `Archivo Black` | `44px` / `30px` | 400 | 1.06 | `-0.025em` | Page thesis heading (max 2 lines) |
| Section H2 | `Archivo Black` | `24px` / `20px` | 400 | 1.15 | `-0.02em` | Major workbench divisions |
| Subhead H3 | `Plus Jakarta Sans` | `18px` / `17px` | 700 | 1.28 | `-0.01em` | Release title, invoice header, certificate block |
| Body | `Plus Jakarta Sans` | `16px` / `16px` | 400 | 1.55 | `0em` | Instructions, license terms, error recovery copy (60-72ch max) |
| UI Control | `Plus Jakarta Sans` | `14px` / `14px` | 600 | 1.2 | `0em` | Buttons, nav links, form labels |
| Data / Hash | `Roboto Mono` | `13px` / `12px` | 400 | 1.45 | `0em` | Shannons, CKB, BPS shares, `fibt1...` invoices, payment hashes, SHA-256 |

## 4. Component Stylings

Only components required by CutSheet's 5 routes:

1. **Top Studio Header & Mode Strip:** Single-line 68px desktop bar (`min-height: 64px`), `1px solid #C3CEC8` bottom rule, brand monogram + wordmark left, 3 primary routes (`Catalog`, `New Release`, `Payout Ledger`) center, and live **Fiber Connection Switch** (`Sandbox` vs `Live fnn RPC`) right with Pudge L1 block readout. Active route carries a `2px solid #0C6B4E` bottom bar. Mobile collapses cleanly into a single row + accessible drawer toggle (`>= 44x44px` tap target).
2. **Primary and Secondary Buttons:** `4px` structural radius, `min-height: 44px`, one-line label (1-3 words max). Primary uses `#0C6B4E` fill + `#F7FAF8` text; hover `#08543D`; `:active` scales to `0.97` in `120ms ease-out`; `:focus-visible` shows a `2px solid #0C6B4E` ring with `2px` offset; disabled reduces opacity to `0.45` with `not-allowed` cursor; loading replaces label cleanly with inline spinner + action verb ("Settling splits...").
3. **10,000-BPS Split Allocation Bar (Custom Studio Primitive):** Recessed `#E4EAE6` trough (`4px` outer radius, `2px` inner segment radius, `4px` padding for concentric geometry) divided proportionally into collaborator segments using stepped emerald/pine/slate tones plus distinct hatch patterns so shares are distinguishable without relying on color alone.
4. **Ruled Release Ledger Table (Not a Card Grid):** Full-width architectural table on desktop (`1px solid #C3CEC8` horizontal rules, `2px solid #0F241D` header baseline, hover row tint `#E9EFEA`, tabular figures right-aligned); collapses cleanly into stacked ruled rows below `768px` with zero horizontal overflow.
5. **Checkout Invoice Sheet and Printable License Certificate:** Elevated `#FFFFFF` sheet (`4px` radius, `1px solid #C3CEC8`, `--elevation-artifact` shadow) displaying real SVG QR / invoice copy control, live status transitions (`Unpaid -> Settling -> Fanning Out -> Settled` or `Partial: 1 Leg Queued`), and SHA-256 + payment-hash verification table.
6. **Form Inputs and Validation:** Visible `<label>` above every input, persistent helper text below complex fields (e.g. Fiber pubkey format, basis points), `44px` minimum height, inline blur validation with `aria-describedby`, and focusable error summary on failed submit.
7. **Empty, Loading, and Error States:** Every data view renders an explicit designed state explaining the exact cause and the next concrete button action (for example: "No queued payouts. Every collaborator leg from your completed orders has settled." or "Local fnn RPC unreachable at 127.0.0.1:8227. Switch to Sandbox Mode or start fnn and retry.").

## 5. Layout Principles and Route Inventory

- **Spacing scale:** 4px base unit (`4, 8, 12, 16, 24, 32, 48, 64`). Tight internal grouping (8-12px), generous separation between sections (40-56px), always more space above headings than below.
- **Container:** `max-width: 1200px`, responsive horizontal gutters (`16px` mobile, `24px` tablet, `32px` desktop).
- **Non-card structural move:** Asymmetric 7/5 studio diptych opening on `/` paired with a full-bleed ruled mastering ledger below, shifting to a split-form/live-conservation workbench on `/releases/new`, an asymmetric audio-deck + invoice sheet on `/releases/:id`, a filterable double-entry ledger on `/ledger`, and a single-column printable certificate document on `/licenses/:code`.
- **Route set (5 real pages, History API routing + Vercel SPA rewrite):**
  - `/` (`Catalog & Studio Desk`): live/sandbox status, asymmetric intro + interactive live split-routing preview, ruled release catalog, direct links to open storefront, create release, or inspect ledger.
  - `/releases/new` (`Release & Split-Sheet Builder`): multi-step form with real Web Crypto SHA-256 file hashing, collaborator BPS table summing strictly to `10,000`, live integer-Shannon conservation calculator, and `dry_run` route pre-flight check.
  - `/releases/:id` (`Buyer Storefront & Instant Checkout`): Web Audio synthesized stem preview player, license tier radio selector, licensee form, Fiber invoice generator, and real-time collaborator `keysend` fan-out cascade.
  - `/ledger` (`Collaborator Payout Ledger & Reconciliation`): double-entry payout table across orders and collaborators, status/release/collaborator filters, one-click idempotent retry for offline collaborator nodes, payment-hash inspector, CSV and JSON export.
  - `/licenses/:code` (`Public Verifiable License & Split Certificate`): shareable/printable proof binding licensee rights, asset SHA-256, buyer payment hash, all collaborator keysend hashes, and live verification check.

## 6. Depth and Elevation

Source: `01-ui-ux-design.md` Craft Floor ("Shadows for depth, borders for structure") and `09-graphics-motion.md` Binding Depth Rules.

- **Rule:** Declare elevation once per layer. Workbench sections, tables, and inputs use crisp `1px` / `2px` structural borders with zero drop shadow. Only the two primary financial artifacts (the active Checkout Invoice Sheet on `/releases/:id` and the Verifiable License Certificate on `/licenses/:code`) and modal/drawer overlays carry `--elevation-artifact` layered shadow.
- **Recessed depth:** Metering troughs (`#E4EAE6` with `inset 0 1px 2px rgba(15, 36, 29, 0.08)`) create physical contrast against the flat mineral workbench and lifted paper sheets.
- **3D / Shader decision:** `None` for WebGL 3D. Justified by the Operate surface mode where numeric legibility, printing clarity, and mobile responsiveness are critical; dimensional depth is carried by the layered mineral-paper wash, fine grain texture, recessed metering troughs, and lifted financial sheets.

## 7. Do's and Don'ts

- **Do:** Keep all currency math in exact integer Shannons (`1 CKB = 100,000,000 Shannons`) with tabular monospace figures.
- **Do:** Display an unmistakable, honest `SANDBOX MODE` vs `LIVE FNN RPC` indicator on every route so judges immediately know what is simulated vs. live.
- **Do:** Use SVG icons with uniform `1.75px` stroke weight (`lucide-react`) paired with text labels; hide decorative icons from screen readers (`aria-hidden="true"`).
- **Do:** Theme browser surfaces (`::selection`, `caret-color`, custom scrollbars, `:focus-visible` rings, `text-underline-offset: 3px`).
- **Don't:** Use em dashes anywhere in UI copy, docs, or code comments.
- **Don't:** Add kickers/eyebrows above headings, 3-equal-card feature rows, fake customer counts, or decorative capsule badges.
- **Don't:** Use emojis as UI icons, clickable `<div>` elements, `transition: all`, or `scale(0)` entrances.

## 8. Responsive Behavior

Tested breakpoints: `1440px` (desktop), `1024px` (laptop), `768px` (tablet), `390px` / `375px` (mobile).

- **Above 1024px:** 7/5 asymmetric studio diptychs, single-line 68px navigation bar, full-width ruled tables with inline actions.
- **768px to 1023px:** 12-column diptych narrows to 7/5 or stacks cleanly where forms require input width; ledger hides secondary hash prefixes behind an inline expand toggle.
- **Below 768px (strict collapse):** All multi-column asymmetric grids collapse to single column; release and payout tables switch to stacked ruled records with key-value rows; primary buttons expand to full width with `>= 44px` height; zero horizontal scroll (`overflow-x: clip` verified without clipping text).

## 9. Signature, Motion, and Depth

- **Motion tier:** Standard (`MOTION 2` / `5`), animating `transform` and `opacity` only.
- **Entrance:** Staggered `scale(0.97) -> scale(1)` + `opacity: 0 -> 1` (`280ms cubic-bezier(0.23, 1, 0.32, 1)`, `40ms` stagger across first 3 visible workbench blocks).
- **Scroll:** Play-once IntersectionObserver reveal on below-fold catalog rows; elements stay permanently visible after entering once.
- **Hover and State:** Crisp `180ms` row surface tint on ledger rows; `120ms` `scale(0.97)` press feedback on buttons; zero animation on high-frequency filter/sort keyboard interactions.
- **One signature moment:** **The Live Split-Fanout Cascade.** When a buyer's Fiber invoice settles, the recessed 10,000-BPS split bar sweeps left-to-right (`transform: scaleX`, `360ms cubic-bezier(0.23, 1, 0.32, 1)`), and each collaborator payout row sequentially locks in its real integer-Shannon amount and `keysend` payment hash (or cleanly flags `Queued (Offline)` with a single retry action).
- **Reduced-motion fallback:** `@media (prefers-reduced-motion: reduce)` sets all transition and animation durations to `0.01ms` and renders final settled/queued states immediately with icon + text indicators.
- **Background treatment:** Layered mineral-paper radial wash (`#F8FAF8 -> #F2F4F2 -> #E7ECE8`) + 3% SVG archival grain overlay (never a flat single-fill background).
- **Depth language:** Border-led workbench structure + recessed `#E4EAE6` metering troughs + lifted `--elevation-artifact` invoice and certificate sheets.
