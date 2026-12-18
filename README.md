# CutSheet

**Instant multi-collaborator split-sheet licensing and royalty settlement desk on Nervos Fiber Network.**

Built for the **Show Me the Use Case: Fiber Network Product Hackathon** (December 2026).

![CutSheet Studio Catalog](docs/screenshots/catalog-desktop.png)

---

## Table of Contents

1. [The Problem](#the-problem)
2. [How CutSheet Works](#how-cutsheet-works)
3. [Screenshots](#screenshots)
4. [Why Nervos Fiber Network](#why-nervos-fiber-network)
5. [System Architecture](#system-architecture)
6. [Routes and User Workflow](#routes-and-user-workflow)
7. [Exact Integer-Shannon Split Math](#exact-integer-shannon-split-math)
8. [Fiber JSON-RPC Integration](#fiber-json-rpc-integration)
9. [Sandbox Mode vs. Live `fnn` RPC](#sandbox-mode-vs-live-fnn-rpc)
10. [Quick Start (Local Development)](#quick-start-local-development)
11. [Connecting a Local Fiber Node (`fnn`)](#connecting-a-local-fiber-node-fnn)
12. [Deploying to Vercel](#deploying-to-vercel)
13. [Project Structure](#project-structure)
14. [Testing and Verification](#testing-and-verification)
15. [Security, Constraints, and Known Limitations](#security-constraints-and-known-limitations)
16. [Post-Hackathon Roadmap](#post-hackathon-roadmap)

---

## The Problem

Independent beatmakers, producers, vocalists, mix engineers, and small digital asset collectives almost always create in groups of 2 to 5 people across different cities or countries. Yet standard digital checkouts pay a single account.

That creates four recurring problems on every small license ($5 to $150):

- **Long payout holds:** Gumroad holds seller funds for 7 days by default, and instant payouts are limited to US sellers after 60 days at an extra 3% fee.
- **High fee stacks on small tickets:** Card processing (2.9% + $0.30 on Stripe), cross-border PayPal fees (2% plus FX spreads, with PayPal receive unavailable in Nigeria and several African markets), and withdrawal fees (for example, Pocketsflow charges 2% + card processing + $2.50 bank transfer + 1% withdrawal) can eat 10% to 35% of a $10 to $25 stem license before collaborators even split the remainder.
- **Manual reconciliation:** One lead producer receives the whole payment, tracks percentages in spreadsheets, and sends manual transfers days or weeks later.
- **No verifiable proof for co-creators or buyers:** Collaborators cannot confirm when a license sold, and buyers rarely receive a license receipt bound cryptographically to both the payment and the exact master file hash.

---

## How CutSheet Works

CutSheet turns an agreed split sheet into an automated settlement rail at checkout:

1. **Lock the split sheet (`/releases/new`):** A collective defines its release, adds 2 to 5 collaborators with their Fiber node public keys, locks basis points at exactly `10,000 BPS` (`100.00%`), hashes the master file locally in the browser using Web Crypto SHA-256, and sets commercial license tiers.
2. **Collect one buyer payment (`/releases/:id`):** A buyer auditions the built-in Web Audio stem preview, selects a license tier, enters their artist or studio name, and pays a single Fiber invoice (`new_invoice`).
3. **Fan out instant `keysend` payouts:** Once the invoice confirms `Paid`, CutSheet computes exact integer-Shannon payouts with `BigInt` (zero floating-point drift) and dispatches spontaneous Fiber `send_payment` calls (`keysend: true`) with `custom_records` TLV metadata to every collaborator.
4. **Recover safely from offline collaborators (`/ledger`):** Online collaborators settle immediately. Any unreachable peer lands in a persistent retry queue so the studio can retry only the missed leg later without double-paying settled collaborators, then export the full ledger as CSV or JSON.
5. **Issue a printable License & Split Certificate (`/licenses/:code`):** The buyer receives a verifiable certificate linking licensee name, project title, commercial rights tier, master SHA-256 fingerprint, buyer Fiber payment hash, and every collaborator payout leg.

---

## Screenshots

### 1. Studio Catalog (`/`)
Overview of active studio releases, 10,000-BPS collaborator split bars, total settled CKB volume, and the queued-leg indicator in the header.

![Studio Catalog](docs/screenshots/catalog-desktop.png)

### 2. Publish Split-Sheet Release (`/releases/new`)
Interactive 10,000-BPS collaborator allocator, Fiber node pubkey validation, browser Web Crypto SHA-256 master file dropzone, and commercial tier pricing.

![Publish Split-Sheet Release](docs/screenshots/new-release-desktop.png)

### 3. Public Release Storefront & Fiber Checkout (`/releases/:id`)
Zero-CDN Web Audio stem previewer, license tier picker, Fiber invoice + 21x21 SVG fingerprint, optional sandbox offline-peer test toggle, and Live Split-Fanout Cascade.

![Release Storefront Checkout](docs/screenshots/storefront-desktop.png)

### 4. Collaborator Payout Ledger & Idempotent Retry (`/ledger`)
Per-leg payout history with status filters, safe single-leg retry for offline peers without double-paying settled collaborators, and CSV/JSON audit exports.

![Collaborator Payout Ledger](docs/screenshots/ledger-desktop.png)

### 5. Commercial License & Split Certificate (`/licenses/:code`)
Printable commercial license binding licensee identity, rights tier, SHA-256 master fingerprint, buyer Fiber payment hash, and every collaborator's payout leg.

![Commercial License and Split Certificate](docs/screenshots/certificate-desktop.png)

---

## Why Nervos Fiber Network

- **No payout minimums or 7-day settlement holds:** Splitting a $12 beat stem across Lagos, Accra, London, and Toronto breaks on card networks and bank wires. Fiber payment channels settle sub-second off-chain with proportional routing fees (~0.1% default fee rate).
- **Spontaneous `keysend` with TLV accounting metadata:** Collaborators do not need to sit online minting invoices for every buyer checkout. CutSheet pushes payouts directly to each collaborator's Fiber `target_pubkey` with `keysend: true` and attaches `release_id`, `order_id`, `split_bps`, and `role` inside `custom_records` (strictly kept under Fiber's 2,048-byte limit).
- **Path to RGB++ and stablecoin UDT channels:** This hackathon build targets CKB Testnet (`Fibt` / Shannons) for straightforward faucet and node verification, while Fiber's channel architecture supports UDT assets including USD-pegged stablecoins for commercial pricing without CKB volatility.

---

## System Architecture

```text
+-------------------------------------------------------------------------+
|                        CutSheet Web App (Vite + React)                  |
|                                                                         |
|  / (Catalog)   /releases/new   /releases/:id   /ledger   /licenses/:id  |
|                                                                         |
|  +-----------------------+  +--------------------+  +-----------------+ |
|  | splitEngine.ts        |  | cryptoHash.ts      |  | store.ts        | |
|  | - BigInt Shannons     |  | - Web Crypto       |  | - localStorage  | |
|  | - 10,000 BPS guard    |  |   SHA-256 hashing  |  |   v1 state      | |
|  | - 0x-hex TLV encoder  |  | - 21x21 QR matrix  |  | - CSV/JSON out  | |
|  +-----------+-----------+  +--------------------+  +-----------------+ |
|              |                                                          |
|              v                                                          |
|  +-------------------------------------------------------------------+  |
|  | fiberRpc.ts (nervosnetwork/fiber JSON-RPC 2.0 Adapter)            |  |
|  |  - Sandbox Adapter (default on Vercel, offline-peer toggle)       |  |
|  |  - Live Adapter (node_info, list_channels, new_invoice,           |  |
|  |    get_invoice, send_payment keysend+dry_run, get_payment)        |  |
|  |  - Live CKB Pudge L1 RPC tip check                                |  |
|  +-----------------------------------+-------------------------------+  |
+--------------------------------------|----------------------------------+
                                       | HTTP JSON-RPC 2.0 (Live Mode)
                                       v
                  +----------------------------------------+
                  | scripts/fnn-cors-proxy.mjs (127.0.0.1) |
                  | Allow-listed 6-method CORS bridge      |
                  +--------------------+-------------------+
                                       | http://127.0.0.1:8227
                                       v
                  +----------------------------------------+
                  | Local Nervos Fiber Daemon (fnn)        |
                  | Testnet (Fibt) Channels & Keysend      |
                  +----------------------------------------+
```

---

## Routes and User Workflow

| Route | View | Primary Capabilities |
| :--- | :--- | :--- |
| `/` | **Studio Catalog** | Browse releases, inspect 10,000-BPS collaborator split bars, view total settled CKB volume, see active queued-leg alert badge. |
| `/releases/new` | **Publish Split Sheet** | Add/remove collaborators, validate Fiber pubkeys and exact `10,000 BPS` sum, hash local files via Web Crypto SHA-256, configure license tiers. |
| `/releases/:id` | **Release Storefront** | Play zero-CDN Web Audio stem previews, select tier, enter licensee details, generate Fiber invoice + visual QR fingerprint, dispatch split fan-out with Live Split-Fanout Cascade. |
| `/ledger` | **Collaborator Payout Ledger** | Filter payout legs (`All`, `Settled`, `Queued Offline`), run idempotent single-leg retries without double-paying settled peers, export CSV or JSON audit reports. |
| `/licenses/:code` | **License & Split Certificate** | Print-ready commercial license certificate showing licensee, rights summary, SHA-256 asset fingerprint, buyer payment hash, and per-collaborator leg hashes. |

---

## Exact Integer-Shannon Split Math

All accounting runs in `src/lib/splitEngine.ts` using native JavaScript `BigInt` over integer Shannons (`1 CKB = 100,000,000 Shannons`):

- **No floating-point money math:** Decimal CKB inputs convert directly by string splitting into exact `BigInt` Shannons.
- **Strict 10,000-BPS invariant:** Split sheets are rejected unless all collaborator basis points are positive integers summing to exactly `10,000` (`100.00%`) and all pubkeys are valid 33-byte compressed hex keys (`0x` + 66 hex chars).
- **Zero-drift Shannon conservation:**
  - `platformFeeShannons = (grossShannons * 150n) / 10_000n` (transparent 1.50% desk fee)
  - `netDistributableShannons = grossShannons - platformFeeShannons`
  - Each collaborator gets `floor((netDistributableShannons * bps) / 10_000n)`.
  - Any integer remainder (`0` to `N-1` Shannons) is deterministically assigned to the lead collaborator so `sum(collaboratorShares) + platformFeeShannons === grossShannons` on every single transaction, including prime numbers and uneven 3-way splits.

---

## Fiber JSON-RPC Integration

`src/lib/fiberRpc.ts` implements JSON-RPC 2.0 builders matching `nervosnetwork/fiber` (`crates/fiber-lib/src/rpc/README.md`):

- `node_info` and `list_channels`: Verify merchant node health, version, and channel count in the connection drawer.
- `new_invoice`: Mints a Testnet (`Fibt`) invoice with `0x`-hex Shannon `amount`, description, and `expiry`.
- `get_invoice`: Verifies `Paid` settlement status before dispatching collaborator legs in Live Mode.
- `send_payment`: Sends spontaneous `keysend: true` payouts to each collaborator's `target_pubkey`, attaches `custom_records` (`0x`-hex u32 keys mapped to `0x`-hex UTF-8 byte values, enforced under 2,048 bytes total), and supports `dry_run: true` route/fee estimation.
- `get_payment`: Queries payment settlement status by `payment_hash`.

Each collaborator payout leg carries its own `idempotencyKey`, `attempts` counter, and `status` (`settled` vs. `queued_offline`). Retrying from `/ledger` only executes un-settled legs and never re-pays settled collaborators.

---

## Sandbox Mode vs. Live `fnn` RPC

Because Vercel serves static frontend bundles without a background Fiber daemon, CutSheet ships with two explicit modes selectable from the top-bar connection pill:

| Feature | Sandbox Mode (Default on Vercel) | Live `fnn` RPC Mode (Local Node) |
| :--- | :--- | :--- |
| `BigInt` 10,000-BPS integer-Shannon split math | Live | Live |
| Fiber `custom_records` 0x-hex TLV encoding | Live | Live |
| Browser Web Crypto SHA-256 master file hashing | Live | Live |
| Web Audio API stem preview playback | Live | Live |
| CKB Pudge L1 testnet tip block check | Live (when browser reaches `testnet.ckb.dev`) | Live |
| `new_invoice`, `get_invoice`, `send_payment` (`keysend`) | Simulated locally in browser (includes offline-peer toggle) | Real JSON-RPC 2.0 to local `fnn` via `npm run rpc-proxy` |
| State persistence & CSV/JSON export | Browser `localStorage` (`cutsheet_state_v1`) | Browser `localStorage` (`cutsheet_state_v1`) |

---

## Quick Start (Local Development)

Requirements: **Node.js 22+** (verified on Node 24).

```bash
git clone https://github.com/Pizzylee001/cutsheet.git
cd cutsheet
npm install
npm test          # Run 7 automated unit tests (split math, TLV, Fiber RPC, idempotent retry)
npm run dev       # Start Vite dev server at http://localhost:5173
npm run build     # Build production bundle into dist/
npm run preview   # Preview built dist/ at http://localhost:4173
```

---

## Connecting a Local Fiber Node (`fnn`)

To run live Fiber Testnet (`Fibt`) invoices and `keysend` payouts against a real local `fnn` node:

1. Start `fnn` on CKB Testnet (`pudge`) with RPC listening on `http://127.0.0.1:8227` and at least `561 CKB` funded from `https://faucet.nervos.org/` (covers 99 CKB channel reserve + usable liquidity + change cell + L1 fee).
2. Start the bundled zero-dependency local CORS bridge in a separate terminal:

```bash
npm run rpc-proxy
```

3. Click **Sandbox · Connect fnn RPC** in the CutSheet top bar, switch to **Live `fnn` RPC** (`http://127.0.0.1:8787`), and click **Test Connection**.

Full setup steps and a 2-minute demo shot list live in [docs/LOCAL-FNN-RUNBOOK.md](docs/LOCAL-FNN-RUNBOOK.md).

---

## Deploying to Vercel

`vercel.json` is preconfigured with History API SPA rewrites and immutable caching for self-hosted fonts in `public/fonts/`.

1. Open Vercel -> **Add New Project** -> import `Pizzylee001/cutsheet`.
2. Keep the Vite defaults (`Build Command: npm run build`, `Output Directory: dist`).
3. Click **Deploy**. No environment variables or secrets are required.

---

## Project Structure

```text
cutsheet/
├── DESIGN.md                        # Design system and normative tokens
├── README.md                        # Project documentation and setup guide
├── index.html                       # App entry HTML
├── package.json                     # Dependencies and npm scripts
├── tsconfig.json                    # TypeScript configuration
├── vercel.json                      # Vercel SPA rewrites and font cache headers
├── vite.config.ts                   # Vite build config (es2022 target for BigInt)
├── public/
│   └── fonts/                       # Self-hosted Archivo Black, Plus Jakarta Sans, Roboto Mono
├── scripts/
│   └── fnn-cors-proxy.mjs           # Local 127.0.0.1 allow-listed CORS bridge for fnn RPC
├── docs/
│   ├── LOCAL-FNN-RUNBOOK.md         # Local fnn testnet setup and 2-minute demo script
│   ├── CKBOOST-SUBMISSION.md        # Quest 2 (15 subtasks) and Quest 3 (4 subtasks) guide
│   └── screenshots/                 # Desktop screenshots of all 5 routes
├── src/
│   ├── App.tsx                      # History API router, live Pudge probe, error boundary
│   ├── main.tsx                     # React mount
│   ├── components/
│   │   ├── FiberConnectionDrawer.tsx # Sandbox / Live fnn RPC switcher and node probe
│   │   ├── SplitAllocationBar.tsx    # Recessed 10,000-BPS bar and Split-Fanout Cascade
│   │   └── StudioHeader.tsx          # Navigation bar, queued-leg badge, RPC status pill
│   ├── lib/
│   │   ├── audioPreview.ts          # Zero-CDN Web Audio stem synthesizer
│   │   ├── cryptoHash.ts            # Browser Web Crypto SHA-256 + 21x21 SVG invoice matrix
│   │   ├── fiberRpc.ts              # nervosnetwork/fiber JSON-RPC builders & retry engine
│   │   ├── splitEngine.ts           # BigInt integer-Shannon math & 0x-hex TLV encoder
│   │   └── store.ts                 # Versioned localStorage state & CSV/JSON export
│   ├── pages/
│   │   ├── CatalogPage.tsx          # Route: /
│   │   ├── NewReleasePage.tsx       # Route: /releases/new
│   │   ├── ReleaseStorefrontPage.tsx# Route: /releases/:id
│   │   ├── PayoutLedgerPage.tsx     # Route: /ledger
│   │   └── LicenseCertificatePage.tsx# Route: /licenses/:code
│   └── styles/
│       └── cutsheet.css             # Design tokens, responsive grids, reduced-motion rules
└── tests/
    └── splitEngine.test.ts          # Automated Node test suite (7 tests across 3 suites)
```

---

## Testing and Verification

- **Unit tests (`npm test`):** 7/7 passing across 3 suites using Node's built-in TypeScript test runner (zero external test framework required).
- **Production build (`npm run build`):** Verified clean Vite 6 bundle with all 3 local fonts included.
- **Browser verification:** Tested in headless Chromium across all 5 routes at `1440px`, `1024px`, `768px`, and `390px` viewports with zero console errors, zero horizontal overflow, verified inline form validation, end-to-end sandbox checkout + split fan-out + certificate routing, and idempotent queued-leg retry on `/ledger`.

---

## Security, Constraints, and Known Limitations

- **Local proxy guardrails:** `scripts/fnn-cors-proxy.mjs` binds strictly to `127.0.0.1` and forwards only 6 allow-listed RPC methods (`node_info`, `list_channels`, `new_invoice`, `get_invoice`, `send_payment`, `get_payment`), blocking channel shutdown or admin calls.
- **Client-side storage in hackathon build:** Releases, orders, and retry queues live in browser `localStorage` so the public demo works with zero backend hosting cost. Production deployment requires a Postgres-backed coordinator owning a managed merchant `fnn` node.
- **Merchant-routed split fan-out:** Because Fiber does not yet provide protocol-native single-invoice atomic multi-recipient splits, the buyer pays one merchant invoice and CutSheet immediately fans out `keysend` payouts. Offline peers queue safely for idempotent retry rather than failing the buyer's license.
- **Testnet asset (`Fibt`):** Production launches will pair CKB channels with RGB++ / stablecoin UDT channels for USD-denominated commercial licenses.

---

## Post-Hackathon Roadmap

1. **Managed Coordinator Backend (Weeks 1 to 4):** Postgres persistence, server-side `fnn` payout worker, automated channel liquidity monitoring, and webhook alerts when a collaborator settles or queues.
2. **Stablecoin UDT & Encrypted Stem Delivery (Weeks 5 to 8):** Support USD-pegged RGB++ / UDT Fiber channels and release time-limited encrypted WAV/ZIP download links immediately upon `Paid` invoice confirmation.
3. **Mobile Wallet UX & Producer Collective Pilot (Weeks 9 to 12):** One-tap Fiber mobile wallet deep links and a 30-day closed beta with 10 independent Afrobeats and indie-game creator collectives across Lagos, Accra, and London.

---

## Hackathon Attribution

Built from scratch for **Show Me the Use Case: Fiber Network Product Hackathon** (Nervos Community Catalyst / CKB / Fiber Network, December 2026).
