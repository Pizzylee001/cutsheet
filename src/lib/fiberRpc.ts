import {
  encodeSplitCustomRecords,
  normalizePubkey,
  type CollaboratorAllocation,
} from './splitEngine.ts';

export type FiberMode = 'sandbox' | 'live';
export type PayoutLegStatus = 'pending' | 'settled' | 'queued_offline' | 'failed';

export interface PayoutLeg {
  id: string;
  collaboratorId: string;
  name: string;
  role: string;
  pubkey: string;
  bps: number;
  amountShannons: string; // serialized bigint string for lossless JSON storage
  status: PayoutLegStatus;
  paymentHash: string | null;
  paymentPreimage: string | null;
  feeShannons: string;
  customRecords: Record<string, string>;
  attempts: number;
  lastError: string | null;
  updatedAt: string;
}

export interface NodeInfoSummary {
  pubkey: string;
  version: string;
  channelCount: number;
}

export interface DryRunSummary {
  routable: boolean;
  estimatedFeeShannons: bigint;
  hops: number;
  reason?: string;
}

export interface InvoiceCreated {
  invoiceAddress: string;
  paymentHash: string;
  amountShannons: bigint;
}

export interface KeysendReceipt {
  paymentHash: string;
  paymentPreimage: string | null;
  feeShannons: bigint;
  status: 'Success' | 'Inflight' | 'Failed';
}

export interface FiberAdapter {
  mode: FiberMode;
  rpcUrl?: string;
  nodeInfo(): Promise<NodeInfoSummary>;
  dryRunRoute(params: { targetPubkey: string; amountShannons: bigint }): Promise<DryRunSummary>;
  createInvoice(params: {
    amountShannons: bigint;
    description: string;
    expirySeconds?: number;
  }): Promise<InvoiceCreated>;
  getInvoiceStatus(paymentHash: string): Promise<'Open' | 'Received' | 'Paid' | 'Cancelled' | 'Expired'>;
  sendKeysend(params: {
    targetPubkey: string;
    amountShannons: bigint;
    customRecords: Record<string, string>;
  }): Promise<KeysendReceipt>;
  verifyPayment(paymentHash: string): Promise<{ status: string; paymentHash: string; feeShannons?: string }>;
}

function toHexQuantity(value: bigint | number): string {
  return `0x${BigInt(value).toString(16)}`;
}

export function buildNewInvoicePayload(params: {
  amountShannons: bigint;
  description: string;
  currency?: 'Fibb' | 'Fibt' | 'Fibd';
  expirySeconds?: number;
}) {
  return {
    jsonrpc: '2.0' as const,
    id: Date.now(),
    method: 'new_invoice' as const,
    params: [
      {
        amount: toHexQuantity(params.amountShannons),
        description: params.description,
        currency: params.currency ?? 'Fibt',
        expiry: toHexQuantity(params.expirySeconds ?? 3600),
      },
    ],
  };
}

export function buildKeysendPayload(params: {
  targetPubkey: string;
  amountShannons: bigint;
  customRecords: Record<string, string>;
  maxFeeRate?: number;
}) {
  return {
    jsonrpc: '2.0' as const,
    id: Date.now(),
    method: 'send_payment' as const,
    params: [
      {
        target_pubkey: normalizePubkey(params.targetPubkey),
        amount: toHexQuantity(params.amountShannons),
        keysend: true,
        custom_records: params.customRecords,
        max_fee_rate: toHexQuantity(params.maxFeeRate ?? 5),
      },
    ],
  };
}

export function buildDryRunPayload(params: { targetPubkey: string; amountShannons: bigint }) {
  return {
    jsonrpc: '2.0' as const,
    id: Date.now(),
    method: 'send_payment' as const,
    params: [
      {
        target_pubkey: normalizePubkey(params.targetPubkey),
        amount: toHexQuantity(params.amountShannons),
        keysend: true,
        dry_run: true,
      },
    ],
  };
}

async function callJsonRpc<T>(rpcUrl: string, payload: Record<string, unknown>): Promise<T> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8000);
  try {
    const res = await fetch(rpcUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });
    if (!res.ok) {
      throw new Error(`Fiber RPC HTTP ${res.status}: ${res.statusText}`);
    }
    const data = (await res.json()) as { result?: T; error?: { code: number; message: string } };
    if (data.error) {
      throw new Error(`Fiber RPC error ${data.error.code}: ${data.error.message}`);
    }
    if (data.result === undefined) {
      throw new Error('Fiber RPC returned an empty result.');
    }
    return data.result;
  } finally {
    clearTimeout(timeout);
  }
}

export function createLiveFiberAdapter(rpcUrl: string): FiberAdapter {
  const endpoint = rpcUrl.trim();
  return {
    mode: 'live',
    rpcUrl: endpoint,
    async nodeInfo() {
      const result = await callJsonRpc<{
        pubkey: string;
        version: string;
        channel_count: string;
      }>(endpoint, { jsonrpc: '2.0', id: Date.now(), method: 'node_info', params: [] });
      return {
        pubkey: result.pubkey,
        version: result.version,
        channelCount: Number(BigInt(result.channel_count || '0x0')),
      };
    },
    async dryRunRoute({ targetPubkey, amountShannons }) {
      try {
        const result = await callJsonRpc<{ fee: string; routers?: unknown[] }>(
          endpoint,
          buildDryRunPayload({ targetPubkey, amountShannons })
        );
        return {
          routable: true,
          estimatedFeeShannons: BigInt(result.fee || '0x0'),
          hops: Math.max(1, result.routers?.length ?? 1),
        };
      } catch (err) {
        return {
          routable: false,
          estimatedFeeShannons: 0n,
          hops: 0,
          reason: err instanceof Error ? err.message : 'Route dry-run failed',
        };
      }
    },
    async createInvoice({ amountShannons, description, expirySeconds }) {
      const result = await callJsonRpc<{
        invoice_address: string;
        invoice: { data: { payment_hash: string } };
      }>(endpoint, buildNewInvoicePayload({ amountShannons, description, expirySeconds }));
      return {
        invoiceAddress: result.invoice_address,
        paymentHash: result.invoice.data.payment_hash,
        amountShannons,
      };
    },
    async getInvoiceStatus(paymentHash: string) {
      const result = await callJsonRpc<{
        status: 'Open' | 'Received' | 'Paid' | 'Cancelled' | 'Expired';
      }>(endpoint, {
        jsonrpc: '2.0',
        id: Date.now(),
        method: 'get_invoice',
        params: [{ payment_hash: paymentHash }],
      });
      return result.status;
    },
    async sendKeysend({ targetPubkey, amountShannons, customRecords }) {
      const result = await callJsonRpc<{
        payment_hash: string;
        payment_preimage?: string | null;
        fee: string;
        status: 'Success' | 'Inflight' | 'Failed';
        failed_error?: string;
      }>(endpoint, buildKeysendPayload({ targetPubkey, amountShannons, customRecords }));

      if (result.status === 'Failed') {
        throw new Error(result.failed_error || 'Fiber send_payment returned Failed status.');
      }
      return {
        paymentHash: result.payment_hash,
        paymentPreimage: result.payment_preimage ?? null,
        feeShannons: BigInt(result.fee || '0x0'),
        status: result.status,
      };
    },
    async verifyPayment(paymentHash: string) {
      const result = await callJsonRpc<{ status: string; payment_hash: string; fee?: string }>(endpoint, {
        jsonrpc: '2.0',
        id: Date.now(),
        method: 'get_payment',
        params: [{ payment_hash: paymentHash }],
      });
      return {
        status: result.status,
        paymentHash: result.payment_hash,
        feeShannons: result.fee ? BigInt(result.fee).toString() : undefined,
      };
    },
  };
}

function deterministicHex(seed: string): string {
  let h1 = 0xdeadbeef ^ seed.length;
  let h2 = 0x41c6ce57 ^ seed.length;
  for (let i = 0; i < seed.length; i += 1) {
    const ch = seed.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  const part = (n: number) => (n >>> 0).toString(16).padStart(8, '0');
  const block = part(h1) + part(h2) + part(h1 ^ 0x9e3779b9) + part(h2 ^ 0x85ebca6b);
  return `0x${(block + block).slice(0, 64)}`;
}

export function createSandboxFiberAdapter(options?: { offlinePubkeys?: Set<string> }): FiberAdapter {
  const offlinePubkeys = options?.offlinePubkeys ?? new Set<string>();
  return {
    mode: 'sandbox',
    async nodeInfo() {
      return {
        pubkey: '02f1be0c7a49b218e54f2d11a0836c77b8d9a1e3c4b5f60718293a4b5c6d7e8f90',
        version: 'fnn-v0.10.1 (sandbox)',
        channelCount: 4,
      };
    },
    async dryRunRoute({ targetPubkey, amountShannons }) {
      const norm = normalizePubkey(targetPubkey);
      if (offlinePubkeys.has(norm)) {
        return {
          routable: false,
          estimatedFeeShannons: 0n,
          hops: 0,
          reason: 'Simulated peer offline: channel liquidity unreachable until peer reconnects.',
        };
      }
      const estimatedFeeShannons = amountShannons / 1000n;
      return { routable: true, estimatedFeeShannons, hops: 2 };
    },
    async createInvoice({ amountShannons, description }) {
      const paymentHash = deterministicHex(`inv:${description}:${amountShannons.toString()}:${Date.now()}`);
      const suffix = paymentHash.slice(2, 54);
      return {
        invoiceAddress: `fibt1${amountShannons.toString()}1p${suffix}sandbox`,
        paymentHash,
        amountShannons,
      };
    },
    async getInvoiceStatus() {
      return 'Paid';
    },
    async sendKeysend({ targetPubkey, amountShannons, customRecords }) {
      const norm = normalizePubkey(targetPubkey);
      if (offlinePubkeys.has(norm)) {
        throw new Error('Peer node offline: queued for idempotent retry once collaborator reconnects.');
      }
      const salt = `${norm}:${amountShannons.toString()}:${customRecords['0x2'] ?? ''}:${Date.now()}`;
      return {
        paymentHash: deterministicHex(`pay:${salt}`),
        paymentPreimage: deterministicHex(`pre:${salt}`),
        feeShannons: amountShannons / 1000n,
        status: 'Success',
      };
    },
    async verifyPayment(paymentHash: string) {
      return {
        status: paymentHash.startsWith('0x') && paymentHash.length === 66 ? 'Success' : 'Unknown',
        paymentHash,
      };
    },
  };
}

export async function executeSplitFanout(params: {
  adapter: FiberAdapter;
  releaseId: string;
  orderId: string;
  allocations: CollaboratorAllocation[];
}): Promise<PayoutLeg[]> {
  const legs: PayoutLeg[] = [];
  const now = new Date().toISOString();

  for (let i = 0; i < params.allocations.length; i += 1) {
    const alloc = params.allocations[i];
    const customRecords = encodeSplitCustomRecords({
      releaseId: params.releaseId,
      orderId: params.orderId,
      role: alloc.role,
      bps: alloc.bps,
    });
    const legId = `${params.orderId}_leg_${i + 1}`;

    try {
      const receipt = await params.adapter.sendKeysend({
        targetPubkey: alloc.pubkey,
        amountShannons: alloc.amountShannons,
        customRecords,
      });
      legs.push({
        id: legId,
        collaboratorId: alloc.collaboratorId,
        name: alloc.name,
        role: alloc.role,
        pubkey: alloc.pubkey,
        bps: alloc.bps,
        amountShannons: alloc.amountShannons.toString(),
        status: 'settled',
        paymentHash: receipt.paymentHash,
        paymentPreimage: receipt.paymentPreimage,
        feeShannons: receipt.feeShannons.toString(),
        customRecords,
        attempts: 1,
        lastError: null,
        updatedAt: now,
      });
    } catch (err) {
      legs.push({
        id: legId,
        collaboratorId: alloc.collaboratorId,
        name: alloc.name,
        role: alloc.role,
        pubkey: alloc.pubkey,
        bps: alloc.bps,
        amountShannons: alloc.amountShannons.toString(),
        status: 'queued_offline',
        paymentHash: null,
        paymentPreimage: null,
        feeShannons: '0',
        customRecords,
        attempts: 1,
        lastError: err instanceof Error ? err.message : 'Collaborator payout failed.',
        updatedAt: now,
      });
    }
  }

  return legs;
}

/**
 * Retries a queued or failed payout leg. Refuses to re-dispatch an already settled leg so
 * repeated clicks or stale UI refreshes can never double-pay a collaborator.
 */
export async function retryQueuedLeg(params: {
  adapter: FiberAdapter;
  leg: PayoutLeg;
  releaseId: string;
  orderId: string;
}): Promise<PayoutLeg> {
  if (params.leg.status === 'settled' && params.leg.paymentHash) {
    throw new Error(`Payout leg ${params.leg.id} is already settled (${params.leg.paymentHash}).`);
  }

  const now = new Date().toISOString();
  const customRecords =
    Object.keys(params.leg.customRecords).length > 0
      ? params.leg.customRecords
      : encodeSplitCustomRecords({
          releaseId: params.releaseId,
          orderId: params.orderId,
          role: params.leg.role,
          bps: params.leg.bps,
        });

  try {
    const receipt = await params.adapter.sendKeysend({
      targetPubkey: params.leg.pubkey,
      amountShannons: BigInt(params.leg.amountShannons),
      customRecords,
    });
    return {
      ...params.leg,
      status: 'settled',
      paymentHash: receipt.paymentHash,
      paymentPreimage: receipt.paymentPreimage,
      feeShannons: receipt.feeShannons.toString(),
      attempts: params.leg.attempts + 1,
      lastError: null,
      updatedAt: now,
    };
  } catch (err) {
    return {
      ...params.leg,
      status: 'queued_offline',
      attempts: params.leg.attempts + 1,
      lastError: err instanceof Error ? err.message : 'Retry failed: peer still unreachable.',
      updatedAt: now,
    };
  }
}

export async function fetchPudgeTipBlock(): Promise<{
  blockNumber: number;
  endpoint: string;
} | null> {
  const endpoints = ['https://testnet.ckbapp.dev/', 'https://testnet.ckb.dev/'];
  for (const endpoint of endpoints) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3500);
    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          jsonrpc: '2.0',
          id: 1,
          method: 'get_tip_block_number',
          params: [],
        }),
        signal: controller.signal,
      });
      if (!res.ok) continue;
      const body = (await res.json()) as { result?: string };
      if (body.result) {
        return { blockNumber: Number(BigInt(body.result)), endpoint };
      }
    } catch {
      // Fall through cleanly when offline or blocked by CORS
    } finally {
      clearTimeout(timer);
    }
  }
  return null;
}
