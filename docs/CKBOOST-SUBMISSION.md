# CutSheet CKBoost Submission Pack (Quest 2 & Quest 3)

**Before you submit on CKBoost:**
1. Read through every answer below and tweak any phrasing so it sounds completely natural in your own voice (the hackathon rules explicitly prohibit submitting unedited AI-generated text).
2. Replace the remaining bracketed placeholders `[YOUR_VERCEL_URL]`, `[YOUR_DEMO_VIDEO_URL]`, and `[YOUR_TEAM_NAME]` with your live links (your GitHub repo URL `https://github.com/Pizzylee001/cutsheet` is already filled in).
3. Do not upload screenshots directly into CKBoost text boxes; if you want to reference screenshots, link to them inside your GitHub repository.

---

# Quest 2: Share Your Project Details

## 1. Team update
Solo builder (Lee) entering for the Show Me the Use Case hackathon. I handled product scoping, split-accounting architecture, frontend engineering, Fiber JSON-RPC integration, and verification from scratch during the hackathon window. Open to bringing on a backend Rust/Node engineer and a Lagos music-community partner post-hackathon for the hosted pilot.

## 2. Team name
`[YOUR_TEAM_NAME]` (suggested: **CutSheet Studio** or **Lee / CutSheet**)

## 3. Project overview
**CutSheet** is an instant multi-collaborator split-sheet licensing and royalty settlement desk built on Nervos Fiber Network. Independent beatmakers, producers, vocalists, mix engineers, and small digital asset collectives publish a release with a locked 10,000-basis-point split sheet and a browser-computed SHA-256 master asset fingerprint. When a buyer pays a single Fiber invoice on the release storefront, CutSheet verifies payment and immediately fans out exact integer-Shannon `keysend` payouts with `custom_records` TLV attribution to every collaborator, queues any offline collaborator leg for idempotent retry without double-paying, and issues a printable Commercial License & Split Certificate.

## 4. Problem or pain point
Digital audio stems, beats, sample packs, and creative asset kits are almost always co-created by 2 to 5 people across cities or countries (for example, a producer in Lagos, a guitarist in Accra, and a mix engineer in London). Yet existing creator checkouts (Gumroad, BeatStars, Paystack links, Stripe) pay a single merchant account.

That creates four daily failures for small collectives:
- **Payout delays:** Gumroad holds creator payouts for 7 days by default, and instant payouts are restricted to US sellers after 60 days at an extra 3% fee.
- **Fee erosion on small tickets:** On a $10 to $25 stem license, card fees (2.9% + $0.30 on Stripe), platform cuts, cross-border PayPal fees (2% plus FX spreads, where PayPal receive is unavailable in Nigeria and several African markets), and bank withdrawal fees (e.g., Pocketsflow charges 2% + card processing + $2.50 bank transfer + 1% withdrawal) eat 10% to 35% of the sale before collaborators even divide what is left.
- **Manual spreadsheet accounting:** One lead producer has to collect funds, track who owns 45% vs. 30% vs. 25%, and send manual transfers days or weeks later.
- **Trust friction:** Co-creators have no cryptographic proof of when a license sold or whether their share matched the agreed split sheet.

## 5. Value proposition
CutSheet turns a collaborative split sheet from a passive PDF into an executable payment rail at checkout:
- **For co-creators:** Zero payout minimums, sub-second settlement directly to each collaborator's Fiber node via spontaneous `keysend`, and a downloadable CSV/JSON audit ledger showing every payment hash and basis-point share.
- **For buyers (artists, filmmakers, indie game studios):** One clean Fiber invoice checkout (no need to pay 4 collaborators separately) and an instant verifiable Commercial License & Split Certificate tied to the asset's SHA-256 hash and payment hash.
- **Beyond raw Fiber RPC:** A raw `fnn` node only moves single payments. CutSheet owns the release catalog, enforces 10,000-BPS exact integer-Shannon math with zero rounding drift, packs accounting metadata into Fiber `custom_records` TLV fields, handles partial-offline collaborator recovery idempotently, and generates legal-ready commercial license certificates.

## 6. Target audience
Primary beachhead: **Independent music producers, Afrobeats/Alté beatmakers, vocalists, and small sample-pack collectives** (2 to 5 collaborators per release) selling non-exclusive and exclusive stem licenses priced between $5 and $150, especially cross-border teams in West Africa, East Africa, Europe, and North America who face PayPal restrictions and high international transfer fees.

Secondary expansion audience: **Indie game asset collectives** (2D/3D artists, sound designers, shader authors) and **independent short-film / creator sound-kit collaborators** who share the same multi-author revenue split problem.

## 7. Market research and size
- **TAM (Global Independent Creator & Digital Licensing Economy):** Roughly $15B+ annual independent music licensing, beat leasing, stock audio, and digital asset kit sales globally (beat marketplaces, sample pack subscriptions, stock SFX, and indie game asset stores combined).
- **SAM (Collaborative Direct-to-Buyer Beat, Stem, and Asset-Pack Sales):** Estimated at $600M to $1.2B per year based on independent beatmakers and asset-pack teams selling direct or via marketplace storefronts (for reference, major beat marketplaces report hundreds of millions in cumulative creator payouts across hundreds of thousands of active producers, with typical non-exclusive leases priced at $20 to $50 and trackouts/stems at $60 to $150).
- **SOM (18-Month Obtainable Market):** Onboarding 250 active collaborative creator collectives (averaging 3 collaborators each, 750 wallets) processing $2,000/month in direct license volume per collective equals **$6.0M annualized GMV**, generating **$90,000/year in gross routing/desk fee revenue** at CutSheet's 1.5% platform fee.
- **Key assumptions:** Average license ticket of $25 (4 to 8 sales/week per collective), 1.5% desk fee undercut relative to 5% to 10%+ Web2 alternatives, and adoption driven first by cross-border collectives where PayPal/Stripe payout friction is acute.

## 8. Competition and differentiation
- **Web2 creator checkouts (Gumroad, BeatStars, Payhip, Pocketsflow):** Good fiat card onboarding, but rely on single-recipient payouts, 7-day holds, regional banking blocks, high fixed per-transaction fees, and no instant cross-border multi-party settlement. BeatStars offers collaborator splits inside its walled marketplace, but takes higher marketplace fees and still settles through PayPal/Stripe rails with country restrictions and holds.
- **On-chain L1 royalty splitters (0xSplits on EVM):** Require high L1 gas fees to deploy split contracts and claim withdrawals, making $10 to $30 stem licenses uneconomical to split across 3 to 5 collaborators on every sale.
- **Other Fiber hackathon projects:** Existing entries cover merchant checkout links, rotating savings circles, hold-invoice AMA queues, tutoring escrow, HTTP 402 AI metering, and bill splitting. CutSheet focuses specifically on **multi-party digital licensing commerce**, combining exact integer-Shannon split fan-out, spontaneous `keysend` + TLV accounting records, offline-peer idempotent retry queues, and verifiable SHA-256 license certificates.

## 9. Product-market fit
Independent producers already negotiate split sheets before releasing stems, and they already lose money and relationships chasing payouts afterward. CutSheet does not invent a new habit; it attaches instant payment execution to an artifact (the split sheet) that creators already agree on. The killer pain point is sharpest in cross-border corridors (such as Nigeria/Ghana to UK/US collaborators) where PayPal receive does not work, wire transfers cost $25+, and micro-licenses ($5 to $30) cannot survive fixed fees.

## 10. Validation and traction
To be transparent: CutSheet was designed and built from scratch during the hackathon window, so we do not claim paid production users or fabricated beta testimonials yet. What we have validated so far:
- **Cost & rail validation:** Benchmarked current published fee and payout policies across Gumroad (7-day payout delay, 2% PayPal fee, US-only 60-day instant payout at 3%), Pocketsflow (2% + card + $2.50 bank + 1% withdrawal), and Stripe (2.9% + $0.30) against Nervos Fiber `keysend` routing (~0.1% proportional routing fee, sub-second settlement, zero payout minimum).
- **Technical validation:** Built and verified the complete 5-route web application, automated unit tests (`npm test`: 7/7 passing covering exact `BigInt` Shannon conservation on prime amounts, 10,000-BPS validation, `custom_records` 0x-hex TLV byte limits, Fiber JSON-RPC 2.0 payload conformance, and idempotent offline-leg retry without double-paying), plus headless browser verification across desktop (`1440px`), laptop (`1024px`), tablet (`768px`), and mobile (`390px`) with zero console errors and zero horizontal overflow.
- **Immediate post-hackathon pilot plan:** Run a 30-day closed beta with 10 Lagos and UK-based Afrobeats producer/vocalist collectives selling testnet and mainnet stem packs, measuring time-to-first-split and repeat buyer checkout conversion.

## 11. User experience, onboarding and go-to-market
**UX & Onboarding:**
- Creators do not see raw hex Shannons or JSON-RPC payloads unless they inspect the audit drawer. They type normal CKB prices and percentages, drag-and-drop a master audio file to compute its SHA-256 fingerprint locally, and lock the split bar at 100.00%.
- Buyers audition stems directly on the storefront with zero account sign-up, enter their artist/project name for the certificate, and pay one Fiber invoice.
- A built-in **Sandbox Mode** lets first-time visitors test an entire purchase, offline collaborator queue, retry, and certificate print in under 60 seconds before running a node.

**Go-to-Market:**
1. **Direct producer-collective seeding (Months 1 to 3):** Partner with 10 to 15 independent beat collectives and producer communities in Lagos, Accra, and London who already sell stem packs on X/Instagram/Discord. Offer zero desk fees for the first 90 days.
2. **Viral storefront loop:** Every license buyer receives a public verifiable CutSheet License Certificate (`/licenses/:code`) and every storefront exposes the transparent collaborator split bar, turning each release link shared on social media into an acquisition channel for other producers.
3. **Wallet & stablecoin partnerships (Months 3 to 6):** Integrate JoyID / Fiber mobile wallets and USD-pegged RGB++ / UDT channels so buyers and creators can transact in stable dollar terms without CKB price exposure.

## 12. Revenue model and sustainability
- **1.5% transparent desk fee per settled license:** Deducted deterministically in integer Shannons inside the split calculation (`platformFeeShannons = gross * 150 / 10_000`) before distributing the remaining 98.5% across collaborators. Far below Web2 marketplace cuts (10% to 30%) and cross-border withdrawal stacks.
- **Optional Pro Studio tier ($15/month post-hackathon):** Custom storefront domains, hosted merchant `fnn` liquidity management (managed channel rebalancing), automated encrypted stem delivery links, and multi-release accounting exports for small labels.
- **Unit economics:** Because Fiber payments settle off-chain without per-sale L1 gas fees, CutSheet remains profitable even on $5 micro-licenses ($0.075 gross fee vs. sub-cent compute/routing overhead).

## 13. Fiber use and system design
CutSheet integrates directly with the official `nervosnetwork/fiber` JSON-RPC 2.0 interface (`src/lib/fiberRpc.ts`):
- **Node & liquidity inspection:** `node_info` and `list_channels` verify merchant node readiness and available outbound channel capacity before checkout.
- **Buyer checkout (`new_invoice` & `get_invoice`):** Mints a single Testnet (`Fibt`) Fiber invoice for the exact `BigInt` Shannon amount (`0x`-hex encoded) and polls `get_invoice` until status confirms `Paid`.
- **Spontaneous collaborator fan-out (`send_payment` with `keysend: true`):** Computes each collaborator's exact integer-Shannon allocation (with deterministic remainder assignment to the lead collaborator so `sum(collaborators) + platformFee === gross` to the single Shannon), encodes structured metadata (`release_id`, `order_id`, `split_bps`, `role`) as `0x`-hex keys and values inside Fiber's `custom_records` map (strictly verified under the 2,048-byte RPC ceiling), and dispatches independent `keysend` payments. Supports `dry_run: true` fee probing.
- **Fault tolerance & idempotency:** Each collaborator leg tracks its own `idempotencyKey`, attempt count, status (`settled` vs. `queued_offline`), and `payment_hash`. If one collaborator node is unreachable, the other collaborators still settle immediately, and retrying from `/ledger` only dispatches un-settled legs, preventing double payments.
- **Browser-to-local-node bridge (`scripts/fnn-cors-proxy.mjs`):** A zero-dependency local CORS proxy forwards only the 6 allow-listed Fiber RPC methods to `http://127.0.0.1:8227` so the web app can speak to a local `fnn` node cleanly.

## 14. Technical implementation and roadmap
**Implemented now:**
- React 19 + TypeScript + Vite 6 five-route SPA (`/`, `/releases/new`, `/releases/:id`, `/ledger`, `/licenses/:code`) with Vercel SPA rewrites (`vercel.json`) and self-hosted local fonts (`Archivo Black`, `Plus Jakarta Sans`, `Roboto Mono`).
- Exact `BigInt` integer-Shannon split engine (`src/lib/splitEngine.ts`) + Fiber JSON-RPC 2.0 adapter (`src/lib/fiberRpc.ts`) + versioned client persistence and CSV/JSON audit export (`src/lib/store.ts`).
- Web Crypto SHA-256 master file hashing, built-in Web Audio API stem preview synthesizer, deterministic SVG invoice fingerprint, and accessible reduced-motion support.
- Automated Node unit tests (`npm test`, 7/7 passing).

**Post-hackathon roadmap:**
- **Weeks 1 to 4 (Hosted Coordinator):** Move release state and payout orchestration to a Postgres + Node backend controlling a managed merchant `fnn` node with automated channel rebalancing and webhook notifications.
- **Weeks 5 to 8 (Stablecoin UDT & Encrypted Delivery):** Add RGB++ / UDT stablecoin channel support so licenses price in USD, plus time-limited encrypted stem download links unlocked upon `Paid` invoice confirmation.
- **Weeks 9 to 12 (Mobile Wallet UX & Pilot):** Deep-link Fiber mobile wallets for one-tap buyer checkout and onboard the first 10 independent producer collectives.

## 15. Security, regulation and key risks
- **Double-pay & rounding risk (mitigated in code):** All money math uses `BigInt` integer Shannons (never JavaScript floats), enforces an exact `sum === gross` invariant, and tracks per-leg settlement status so retries skip settled collaborators.
- **RPC exposure risk (mitigated in code):** The local CORS proxy (`scripts/fnn-cors-proxy.mjs`) binds strictly to `127.0.0.1` and allow-lists only 6 RPC methods, blocking destructive or administrative node RPCs (`shutdown_channel`, wallet exports, etc.).
- **Channel liquidity & offline peers:** A merchant node needs outbound liquidity to fan out splits. CutSheet mitigates offline peers via persistent retry queues; production will add automated channel balancing and optional hold-invoice escrow for high-value exclusive buyouts.
- **Regulatory & copyright considerations:** CutSheet acts as software tooling for direct peer-to-peer payment routing and commercial license documentation rather than a custodian of pooled fiat deposits. Creators remain responsible for owning the underlying copyright to assets they publish; SHA-256 asset hashing and transparent split certificates provide an audit trail in case of rights disputes.

---

# Quest 3: Project Submission

## 1. Project pitch (2 to 3 sentences)
CutSheet is an instant multi-collaborator split-sheet licensing and royalty settlement desk on Nervos Fiber Network. Independent producers, vocalists, and digital asset collectives attach a locked 10,000-BPS split sheet and SHA-256 asset hash to a release so every buyer's single Fiber invoice payment immediately fans out exact integer-Shannon `keysend` payouts to every collaborator, queues offline peers for safe idempotent retry, and issues a verifiable Commercial License & Split Certificate.

## 2. Demo video
`[YOUR_DEMO_VIDEO_URL]`

*(Note for description next to the video link: This 2-minute walkthrough covers the complete creator-to-buyer journey across all 5 routes: publishing a 10,000-BPS split sheet with browser SHA-256 hashing, previewing stems and generating a Fiber invoice on the storefront, executing the instant multi-collaborator split fan-out with an offline peer queued, retrying the queued leg idempotently from the Payout Ledger, and opening the printable Commercial License & Split Certificate. As called out in the video, the hosted Vercel checkout runs in Sandbox Mode simulating `fnn` RPC responses locally, while the same UI switches to live Fiber JSON-RPC when pointed at a local `fnn` testnet node via `npm run rpc-proxy`.)*

## 3. Hosted demo / interface and testing instructions
- **Live Hosted App (Vercel):** `[YOUR_VERCEL_URL]`
- **Source Code Repository (GitHub):** `https://github.com/Pizzylee001/cutsheet`

**Quick 60-Second Test Guide (No Node Required, Sandbox Mode):**
1. Open `[YOUR_VERCEL_URL]` to view the **Catalog** (`/`). Note the live `1 queued leg` badge in the top navigation showing a pre-seeded partial settlement.
2. Click **Open Storefront** on **Lagos Midnight Stems** (`/releases/rel_lagos_midnight`).
3. Click the **Play** button to audition the built-in Web Audio stem loop, select a license tier, enter any licensee name (e.g., `Kemi Adeyemi`), and optionally check the **Sandbox test toggle** to simulate the 3rd collaborator node being offline.
4. Click **Generate 200 CKB Fiber Invoice** to mint a `fibt1...` invoice and visual matrix, then click **Pay Sandbox Invoice & Dispatch Splits** to watch the exact integer-Shannon `keysend` fan-out.
5. Click **Open License Certificate** (`/licenses/...`) to inspect the printable SHA-256 license proof, or click **Retry Queued Leg** to visit the **Payout Ledger** (`/ledger`), retry the queued leg without double-paying settled collaborators, and export the CSV/JSON audit trail.
6. Visit **New Release** (`/releases/new`) to test the 10,000-BPS validator and drop any local file into the browser Web Crypto SHA-256 hasher.

**Testing Against a Real Local `fnn` Testnet Node:**
1. Clone `https://github.com/Pizzylee001/cutsheet`, run `npm install`, and run `npm test` (verifies all 7 integer-Shannon math, Fiber RPC builder, and idempotent retry tests).
2. Run a local CKB Testnet `fnn` node on `http://127.0.0.1:8227` and start the allow-listed bridge with `npm run rpc-proxy`.
3. Click **Sandbox · Connect fnn RPC** in the CutSheet top bar, switch to **Live `fnn` RPC** (`http://127.0.0.1:8787`), and click **Test Connection**.

## 4. What works now and what comes next
**What works right now:**
- Full 5-page responsive web product (`/`, `/releases/new`, `/releases/:id`, `/ledger`, `/licenses/:code`) verified on desktop and mobile with zero console errors.
- Exact `BigInt` integer-Shannon split conservation engine (`sum(collaborators) + 1.5% fee === gross`, 0 rounding drift) and strict 10,000-BPS validation.
- Real `nervosnetwork/fiber` JSON-RPC 2.0 client (`node_info`, `list_channels`, `new_invoice`, `get_invoice`, `send_payment` with `keysend: true`, `custom_records` 0x-hex TLV encoding, `dry_run: true`, and `get_payment`) plus an allow-listed local CORS proxy (`scripts/fnn-cors-proxy.mjs`).
- Idempotent per-leg payout queue and retry logic so offline collaborators can be paid later without double-paying settled peers.
- Real browser Web Crypto SHA-256 asset hashing, Web Audio stem previews, printable license certificates, and CSV/JSON audit exports.

**What is simulated / mocked in the hosted demo:**
- Because Vercel serves static frontend files without a running Fiber daemon, the default hosted **Sandbox Mode** simulates `new_invoice` and `send_payment` responses locally (and lets reviewers toggle an offline collaborator on demand). Switching to **Live `fnn` RPC** in the header drawer uses real Fiber JSON-RPC against a local testnet node.
- Release catalog and order history persist in browser `localStorage` rather than a hosted multi-user database.
- Audio previews use synthesized Web Audio loops rather than streaming commercial MP3/WAV masters from object storage.

**What comes next:**
1. Move payout orchestration and release storage into a managed Postgres + Node coordinator controlling a funded merchant `fnn` node with automated channel rebalancing.
2. Add RGB++ / UDT stablecoin channel support so creators can price commercial licenses in USD equivalents.
3. Add encrypted, payment-hash-gated stem download links and mobile Fiber wallet deep-linking for one-tap buyer checkout.
4. Pilot with 10 independent Afrobeats and indie-game creator collectives across Lagos, Accra, and London.
