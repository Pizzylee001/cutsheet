import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  SHANNONS_PER_CKB,
  PLATFORM_FEE_BPS,
  ckbToShannons,
  formatShannonsAsCkb,
  validateSplitSheet,
  computeSplitPlan,
  encodeSplitCustomRecords,
  type CollaboratorSplit,
} from '../src/lib/splitEngine.ts';
import {
  buildNewInvoicePayload,
  buildKeysendPayload,
  buildDryRunPayload,
  executeSplitFanout,
  retryQueuedLeg,
  type PayoutLeg,
  type FiberAdapter,
} from '../src/lib/fiberRpc.ts';
import { createInitialState, buildLedgerCsv } from '../src/lib/store.ts';

const SAMPLE_COLLABS: CollaboratorSplit[] = [
  {
    id: 'c1',
    name: 'Tunde A.',
    role: 'Lead Producer',
    bps: 5000,
    pubkey: '02' + 'a1'.repeat(32),
  },
  {
    id: 'c2',
    name: 'Amara K.',
    role: 'Vocalist',
    bps: 3000,
    pubkey: '03' + 'b2'.repeat(32),
  },
  {
    id: 'c3',
    name: 'Kofi M.',
    role: 'Mix Engineer',
    bps: 2000,
    pubkey: '02' + 'c3'.repeat(32),
  },
];

describe('Integer-Shannon Split Engine', () => {
  it('converts decimal CKB strings into exact bigint Shannons without float drift', () => {
    assert.equal(ckbToShannons('200'), 200n * SHANNONS_PER_CKB);
    assert.equal(ckbToShannons('199.99999999'), 19_999_999_999n);
    assert.equal(ckbToShannons('0.00000001'), 1n);
    assert.equal(formatShannonsAsCkb(19_700_000_000n), '197.00');
    assert.equal(formatShannonsAsCkb(9_850_000_001n, 8), '98.50000001');
  });

  it('rejects split sheets whose basis points do not sum to 10,000 or have invalid pubkeys', () => {
    const valid = validateSplitSheet(SAMPLE_COLLABS);
    assert.equal(valid.ok, true);

    const under = validateSplitSheet([
      { ...SAMPLE_COLLABS[0], bps: 4999 },
      SAMPLE_COLLABS[1],
      SAMPLE_COLLABS[2],
    ]);
    assert.equal(under.ok, false);
    assert.match(under.errors.join(' '), /10,000/);

    const duplicatePubkey = validateSplitSheet([
      SAMPLE_COLLABS[0],
      { ...SAMPLE_COLLABS[1], pubkey: SAMPLE_COLLABS[0].pubkey },
      SAMPLE_COLLABS[2],
    ]);
    assert.equal(duplicatePubkey.ok, false);
    assert.match(duplicatePubkey.errors.join(' '), /duplicate/i);

    const badPubkey = validateSplitSheet([
      { ...SAMPLE_COLLABS[0], pubkey: 'not-a-pubkey' },
      SAMPLE_COLLABS[1],
      SAMPLE_COLLABS[2],
    ]);
    assert.equal(badPubkey.ok, false);
  });

  it('conserves every single Shannon across prime gross amounts and 3-way uneven BPS splits', () => {
    const uneven: CollaboratorSplit[] = [
      { id: 'u1', name: 'A', role: 'Producer', bps: 3334, pubkey: '02' + '11'.repeat(32) },
      { id: 'u2', name: 'B', role: 'Vocalist', bps: 3333, pubkey: '03' + '22'.repeat(32) },
      { id: 'u3', name: 'C', role: 'Engineer', bps: 3333, pubkey: '02' + '33'.repeat(32) },
    ];

    const testAmounts = [
      200n * SHANNONS_PER_CKB,
      100_000_007n,
      999_999_999n,
      1n,
      53n,
      77_777_777_777n,
    ];

    for (const gross of testAmounts) {
      const plan = computeSplitPlan(gross, uneven, PLATFORM_FEE_BPS);
      const legSum = plan.allocations.reduce((acc, item) => acc + item.amountShannons, 0n);
      assert.equal(plan.platformFeeShannons + legSum, gross, `Conservation failed for ${gross}`);
      assert.equal(plan.netDistributableShannons, legSum);
    }

    const standardPlan = computeSplitPlan(200n * SHANNONS_PER_CKB, SAMPLE_COLLABS, PLATFORM_FEE_BPS);
    assert.equal(standardPlan.platformFeeShannons, 3n * SHANNONS_PER_CKB);
    assert.equal(standardPlan.allocations[0].amountShannons, 9_850_000_000n);
    assert.equal(standardPlan.allocations[1].amountShannons, 5_910_000_000n);
    assert.equal(standardPlan.allocations[2].amountShannons, 3_940_000_000n);
  });

  it('encodes custom_records TLV entries as 0x-prefixed hex under Fiber 2048-byte total limit', () => {
    const records = encodeSplitCustomRecords({
      releaseId: 'rel_lagos_midnight',
      orderId: 'ord_001',
      role: 'Lead Producer',
      bps: 5000,
    });
    assert.ok(records['0x1'].startsWith('0x'));
    assert.ok(records['0x2'].startsWith('0x'));
    assert.ok(records['0x3'].startsWith('0x'));
    assert.ok(records['0x4'].startsWith('0x'));
    const totalBytes = Object.values(records).reduce((sum, hex) => sum + (hex.length - 2) / 2, 0);
    assert.ok(totalBytes <= 2048);
  });
});

describe('Fiber JSON-RPC Builders and Idempotent Split Fan-Out', () => {
  it('constructs Fiber RPC payloads matching nervosnetwork/fiber RPC spec', () => {
    const inv = buildNewInvoicePayload({
      amountShannons: 20_000_000_000n,
      description: 'CutSheet license: Lagos Midnight Stems (WAV + Stems)',
      currency: 'Fibt',
      expirySeconds: 3600,
    });
    assert.equal(inv.method, 'new_invoice');
    assert.equal(inv.params[0].amount, '0x4a817c800');
    assert.equal(inv.params[0].currency, 'Fibt');

    const ks = buildKeysendPayload({
      targetPubkey: SAMPLE_COLLABS[0].pubkey,
      amountShannons: 9_850_000_000n,
      customRecords: { '0x1': '0x72656c' },
    });
    assert.equal(ks.method, 'send_payment');
    assert.equal(ks.params[0].keysend, true);
    assert.equal(ks.params[0].target_pubkey, SAMPLE_COLLABS[0].pubkey);
    assert.equal(ks.params[0].amount, '0x24b1b1280');

    const dry = buildDryRunPayload({
      targetPubkey: SAMPLE_COLLABS[1].pubkey,
      amountShannons: 100_000_000n,
    });
    assert.equal(dry.params[0].dry_run, true);
    assert.equal(dry.params[0].keysend, true);
  });

  it('settles online collaborators, queues offline collaborators, and retries idempotently without double-paying', async () => {
    let sendCalls = 0;
    let offlineKofi = true;

    const adapter: FiberAdapter = {
      mode: 'sandbox',
      async nodeInfo() {
        return { pubkey: '02' + '00'.repeat(32), version: 'fnn-sandbox', channelCount: 3 };
      },
      async dryRunRoute() {
        return { routable: true, estimatedFeeShannons: 0n, hops: 1 };
      },
      async createInvoice({ amountShannons }) {
        return {
          invoiceAddress: 'fibt1sandboxinvoice',
          paymentHash: '0x' + 'aa'.repeat(32),
          amountShannons,
        };
      },
      async getInvoiceStatus() {
        return 'Paid';
      },
      async sendKeysend({ targetPubkey }) {
        sendCalls += 1;
        if (targetPubkey === SAMPLE_COLLABS[2].pubkey && offlineKofi) {
          throw new Error('Peer offline: route unavailable');
        }
        return {
          paymentHash: '0x' + sendCalls.toString(16).padStart(64, '0'),
          paymentPreimage: '0x' + 'ff'.repeat(32),
          feeShannons: 1000n,
          status: 'Success',
        };
      },
      async verifyPayment(hash) {
        return { status: 'Success', paymentHash: hash };
      },
    };

    const plan = computeSplitPlan(200n * SHANNONS_PER_CKB, SAMPLE_COLLABS, PLATFORM_FEE_BPS);
    const initialLegs: PayoutLeg[] = await executeSplitFanout({
      adapter,
      releaseId: 'rel_1',
      orderId: 'ord_1',
      allocations: plan.allocations,
    });

    assert.equal(initialLegs.filter((l) => l.status === 'settled').length, 2);
    assert.equal(initialLegs.filter((l) => l.status === 'queued_offline').length, 1);
    assert.equal(sendCalls, 3);

    // Attempting to retry an already-settled leg must refuse without calling adapter again.
    await assert.rejects(
      () => retryQueuedLeg({ adapter, leg: initialLegs[0], releaseId: 'rel_1', orderId: 'ord_1' }),
      /already settled/i
    );
    assert.equal(sendCalls, 3);

    // Bring Kofi's node online and retry only the queued leg.
    offlineKofi = false;
    const retried = await retryQueuedLeg({
      adapter,
      leg: initialLegs[2],
      releaseId: 'rel_1',
      orderId: 'ord_1',
    });
    assert.equal(retried.status, 'settled');
    assert.equal(retried.attempts, 2);
    assert.equal(sendCalls, 4);
  });
});

describe('Studio Store and CSV Audit Export', () => {
  it('initializes sample orders with exact integer-Shannon conservation and valid CSV rows', () => {
    const state = createInitialState();
    assert.equal(state.releases.length, 3);
    assert.equal(state.orders.length, 2);

    for (const order of state.orders) {
      const legSum = order.legs.reduce((s, l) => s + BigInt(l.amountShannons), 0n);
      assert.equal(BigInt(order.platformFeeShannons) + legSum, BigInt(order.grossShannons));
    }

    const csv = buildLedgerCsv(state.orders);
    const lines = csv.trim().split('\n');
    assert.equal(lines.length, 6); // 1 header + 3 legs (order 1) + 2 legs (order 2)
    assert.match(lines[0], /certificate_code/);
    assert.match(csv, /CS-8F2A/);
    assert.match(csv, /queued_offline/);
  });
});

