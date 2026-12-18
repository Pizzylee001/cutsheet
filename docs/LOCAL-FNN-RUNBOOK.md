# Local Fiber Node (`fnn`) Setup & Demo Runbook

CutSheet works out of the box on Vercel in **Sandbox Mode** so anyone can test all 5 routes without installing a node. If you want to demo real Nervos Fiber testnet invoices and `keysend` split payouts on your laptop, follow this runbook.

## 1. Prerequisites

- Node.js 22+ installed locally
- A Nervos Fiber Network node (`fnn`) running on CKB Testnet (`pudge`), either from the official [nervosnetwork/fiber releases](https://github.com/nervosnetwork/fiber/releases) or Docker image
- At least **561 CKB** of testnet CKB per node from the official faucet (`https://faucet.nervos.org/`), which covers the 99 CKB channel reserve (98 commitment + 1 shutdown fee), 400 CKB usable liquidity, 61 CKB change cell, and 1 CKB L1 fee

## 2. Start `fnn` on Testnet (RPC on `127.0.0.1:8227`)

Start your testnet `fnn` node with JSON-RPC listening on `127.0.0.1:8227` (the default `fnn` RPC port). Verify it responds:

```bash
curl -s -X POST http://127.0.0.1:8227 \
  -H "Content-Type: application/json" \
  -d '{"jsonrpc":"2.0","id":1,"method":"node_info","params":[]}'
```

You should see JSON containing your `node_id`, `version`, and `addresses`.

If you want to execute live `send_payment` (`keysend: true`) payouts to collaborator pubkeys, open funded Fiber channels between your merchant node and your test peer node(s) (or public testnet bootstrap peers listed in the Fiber docs).

## 3. Start the Local CORS Bridge

Browsers block direct `fetch` calls from `http://localhost:5173` (or your Vercel URL) to `http://127.0.0.1:8227` unless CORS headers are present. CutSheet ships with a zero-dependency local proxy that only allows the 6 read/payment methods CutSheet uses (`node_info`, `list_channels`, `new_invoice`, `get_invoice`, `send_payment`, `get_payment`).

In one terminal:

```bash
npm run rpc-proxy
```

By default it listens on `http://127.0.0.1:8787` and forwards to `http://127.0.0.1:8227`. Override with environment variables if needed:

```bash
FNN_RPC_URL=http://127.0.0.1:8227 PROXY_PORT=8787 npm run rpc-proxy
```

## 4. Connect CutSheet to Your Local `fnn` Node

1. Start CutSheet (`npm run dev`) or open your deployed Vercel URL.
2. Click the **Sandbox · Connect fnn RPC** pill in the top-right header.
3. Switch mode to **Live `fnn` RPC**.
4. Confirm the RPC URL is `http://127.0.0.1:8787` and click **Test Connection**.
5. When `node_info` succeeds, CutSheet displays your node version, active channel count, and switches checkout calls (`new_invoice`, `get_invoice`, `send_payment`) to live Fiber JSON-RPC.

## 5. Two-Minute Hackathon Demo Video Shot List

Use this exact sequence when recording your Quest 3 demo video (aim for 90 to 120 seconds, clear microphone, 1440px browser window):

1. **0:00 to 0:15 (Problem & Catalog `/`)**: Show the Catalog page. Explain in one sentence: "Independent producers and vocalists split beats and stems across countries, yet digital checkouts pay one person after a 7-day hold. CutSheet settles every collaborator instantly on Nervos Fiber."
2. **0:15 to 0:35 (Publish Split Sheet `/releases/new`)**: Click **New Release**. Show the 10,000-BPS split allocator rejecting an uneven split, locking cleanly at `100.00%`, and hashing a local audio/asset file in the browser with Web Crypto SHA-256.
3. **0:35 to 1:10 (Checkout & Instant Fan-Out `/releases/rel_lagos_midnight`)**: Open **Lagos Midnight Stems**. Play 3 seconds of the built-in Web Audio stem preview. Toggle the offline-peer checkbox on the third collaborator (or demonstrate live `fnn` RPC if running locally). Enter a buyer name, click **Generate 200 CKB Fiber Invoice**, show the `fibt1...` invoice and QR fingerprint, and click **Pay Sandbox Invoice & Dispatch Splits** (or **Verify Paid on fnn & Dispatch Splits**). Point out the Live Split-Fanout Cascade settling two collaborators right away while queueing the offline collaborator.
4. **1:10 to 1:35 (Idempotent Retry & Export `/ledger`)**: Click **Retry Queued Leg**. Show the Payout Ledger filtering to queued legs, click **Retry Keysend**, and point out that only the missed collaborator is paid while the two already-settled legs stay untouched. Mention the CSV/JSON audit export button.
5. **1:35 to 1:55 (Certificate `/licenses/...` & Honesty Note)**: Open the issued **Commercial License & Split Certificate**, showing the licensee name, asset SHA-256 hash, buyer payment hash, and per-collaborator payouts. End by stating clearly which step ran in Sandbox Mode vs. Live `fnn` RPC and what comes next (merchant server daemon + stablecoin UDT channels).
