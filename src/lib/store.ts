import {
  PLATFORM_FEE_BPS,
  type CollaboratorSplit,
  computeSplitPlan,
  encodeSplitCustomRecords,
} from './splitEngine.ts';
import type { FiberMode, PayoutLeg } from './fiberRpc.ts';

export interface LicenseTier {
  id: string;
  name: string;
  priceCkb: string;
  rightsSummary: string;
  deliverableFormat: string;
}

export interface StudioRelease {
  id: string;
  title: string;
  subtitle: string;
  genreOrCategory: string;
  bpm?: number;
  assetFileName: string;
  assetSha256: string;
  audioPreset: 'afrobeats' | 'lofi' | 'synth';
  isSample: boolean;
  createdAt: string;
  collaborators: CollaboratorSplit[];
  tiers: LicenseTier[];
}

export interface LicenseOrder {
  id: string;
  certificateCode: string;
  releaseId: string;
  releaseTitle: string;
  tierId: string;
  tierName: string;
  rightsSummary: string;
  assetSha256: string;
  licenseeName: string;
  licenseeProject: string;
  mode: FiberMode;
  buyerInvoiceAddress: string;
  buyerPaymentHash: string;
  grossShannons: string;
  platformFeeShannons: string;
  netDistributableShannons: string;
  createdAt: string;
  legs: PayoutLeg[];
}

export interface CutSheetState {
  version: 1;
  mode: FiberMode;
  rpcUrl: string;
  simulatedOfflinePubkeys: string[];
  releases: StudioRelease[];
  orders: LicenseOrder[];
}

const STORAGE_KEY = 'cutsheet_state_v1';

export function createInitialState(): CutSheetState {
  const lagosCollabs: CollaboratorSplit[] = [
    {
      id: 'col_tunde',
      name: 'Tunde A.',
      role: 'Lead Producer',
      bps: 5000,
      pubkey: '02a14f8c9012b73e4d5561c82a9034f1e2d3c4b5a69788796a5b4c3d2e1f0a1b2c',
    },
    {
      id: 'col_amara',
      name: 'Amara K.',
      role: 'Vocalist',
      bps: 3000,
      pubkey: '03b25e9d0123c84f5e6672d93b014502f3e4d5c6b7a8998a7b6c5d4e3f2a1b2c3d',
    },
    {
      id: 'col_kofi',
      name: 'Kofi M.',
      role: 'Mix Engineer',
      bps: 2000,
      pubkey: '02c36fae1234d9506f7783ea4c12561304f5e6d7c8b9aa9b8c7d6e5f4a3b2c3d4e',
    },
  ];

  const jakartaCollabs: CollaboratorSplit[] = [
    {
      id: 'col_raka',
      name: 'Raka P.',
      role: 'Beatmaker',
      bps: 6000,
      pubkey: '03d470bf2345ea61708894fb5d2367241506f7e8d9cabbac9d8e7f6a5b4c3d4e5f',
    },
    {
      id: 'col_sari',
      name: 'Sari W.',
      role: 'Foley Designer',
      bps: 4000,
      pubkey: '02e581c03456fb728199a50c6e347835261708f9eadbccbd0e9f8a7b6c5d4e5f60',
    },
  ];

  const pixelCollabs: CollaboratorSplit[] = [
    {
      id: 'col_niyi',
      name: 'Niyi O.',
      role: 'Sound Designer',
      bps: 4500,
      pubkey: '02f692d145670c8392aab61d7f4589463728190afbecddce1fa09b8c7d6e5f6071',
    },
    {
      id: 'col_maya',
      name: 'Maya L.',
      role: 'Synth Composer',
      bps: 3500,
      pubkey: '0307a3e256781d94a3bbc72e80569a5748392a1b0cfdeedf20b1ac9d8e7f607182',
    },
    {
      id: 'col_dan',
      name: 'Dan T.',
      role: 'Mastering',
      bps: 2000,
      pubkey: '0218b4f367892ea5b4ccd83f9167ab68594a3b2c1d0effe031c2bd0e9f80718293',
    },
  ];

  const lagosRelease: StudioRelease = {
    id: 'rel_lagos_midnight',
    title: 'Lagos Midnight Stems',
    subtitle: 'Afrobeats 24-bit WAV + 8 Isolated Trackout Stems',
    genreOrCategory: 'Afrobeats Stems',
    bpm: 108,
    assetFileName: 'lagos-midnight-stems-24bit.zip',
    assetSha256: '8f4c2a19d3b7e05691c4a82e7b10f6d2c3e9a1b4d8f2057c9e6a3b1d4f802a9c',
    audioPreset: 'afrobeats',
    isSample: true,
    createdAt: '2026-12-17T10:15:00.000Z',
    collaborators: lagosCollabs,
    tiers: [
      {
        id: 'tier_demo',
        name: 'Non-Exclusive MP3 Lease',
        priceCkb: '50',
        rightsSummary: 'Up to 50,000 audio streams, 1 music video, non-exclusive credit required.',
        deliverableFormat: '320kbps MP3 + Split Certificate',
      },
      {
        id: 'tier_stems',
        name: 'WAV + Trackout Stems',
        priceCkb: '200',
        rightsSummary: 'Up to 500,000 streams, commercial monetization, 8 isolated 24-bit WAV stems.',
        deliverableFormat: '24-bit WAV + 8 Stems + Split Certificate',
      },
      {
        id: 'tier_sync',
        name: 'Commercial Sync License',
        priceCkb: '500',
        rightsSummary: 'Unlimited streaming, broadcast and YouTube Content ID clearance included.',
        deliverableFormat: '24-bit Master + Stems + Full Sync Certificate',
      },
    ],
  };

  const jakartaRelease: StudioRelease = {
    id: 'rel_jakarta_lofi',
    title: 'Jakarta Lo-Fi Drum Kit Vol. 4',
    subtitle: '120 Analog One-Shots + Street Rain Foley Pack',
    genreOrCategory: 'Sample Pack',
    bpm: 84,
    assetFileName: 'jakarta-lofi-vol4-kit.zip',
    assetSha256: '4b91e72c6d0a83f519e2c4b7a0d6f8315c2e9b4a7d106f8e3a5c2b9d7e14f602',
    audioPreset: 'lofi',
    isSample: true,
    createdAt: '2026-12-16T14:40:00.000Z',
    collaborators: jakartaCollabs,
    tiers: [
      {
        id: 'tier_indie',
        name: 'Indie Producer Pack',
        priceCkb: '80',
        rightsSummary: 'Royalty-free sample clearance for independent releases and client beats.',
        deliverableFormat: '120 WAV One-Shots + License Certificate',
      },
      {
        id: 'tier_studio',
        name: 'Multi-Seat Studio Pack',
        priceCkb: '240',
        rightsSummary: 'Covers up to 5 studio producers plus commercial film and game trailers.',
        deliverableFormat: 'WAV + Ableton Rack + License Certificate',
      },
    ],
  };

  const pixelRelease: StudioRelease = {
    id: 'rel_pixel_sfx',
    title: 'Pixel Synth Game SFX Pack',
    subtitle: '64 Seamless Loops + UI Stingers for Indie Games',
    genreOrCategory: 'Game Audio',
    bpm: 124,
    assetFileName: 'pixel-synth-sfx-64.zip',
    assetSha256: 'c2e7a481f90b3d65e1a7c8429f0b5d3e6a1c8f42b709e3d5a6c1f824b9e0d3a7',
    audioPreset: 'synth',
    isSample: true,
    createdAt: '2026-12-15T18:20:00.000Z',
    collaborators: pixelCollabs,
    tiers: [
      {
        id: 'tier_single_title',
        name: 'Single Game Title',
        priceCkb: '120',
        rightsSummary: 'Commercial distribution across PC, web, and mobile for 1 shipped game.',
        deliverableFormat: '64 OGG/WAV Loops + Split Certificate',
      },
      {
        id: 'tier_studio_catalog',
        name: 'Studio Unlimited',
        priceCkb: '360',
        rightsSummary: 'Unlimited game titles and DLC releases for one studio entity.',
        deliverableFormat: '64 WAV Masters + Source MIDI + Certificate',
      },
    ],
  };

  const samplePlan = computeSplitPlan(20_000_000_000n, lagosCollabs, PLATFORM_FEE_BPS);
  const sampleOrder1: LicenseOrder = {
    id: 'ord_sample_001',
    certificateCode: 'CS-8F2A',
    releaseId: lagosRelease.id,
    releaseTitle: lagosRelease.title,
    tierId: 'tier_stems',
    tierName: 'WAV + Trackout Stems',
    rightsSummary: lagosRelease.tiers[1].rightsSummary,
    assetSha256: lagosRelease.assetSha256,
    licenseeName: 'Zara Osei (Sample Buyer)',
    licenseeProject: 'Accra Nights EP',
    mode: 'sandbox',
    buyerInvoiceAddress: 'fibt1200000000001p8f2a9c4d1e7b0356a8c2f4e9d1b6a0357c9e2f4a8b1d6c0e3f5a9sandbox',
    buyerPaymentHash: '0x8f2a9c4d1e7b0356a8c2f4e9d1b6a0357c9e2f4a8b1d6c0e3f5a9123456789ab',
    grossShannons: samplePlan.grossShannons.toString(),
    platformFeeShannons: samplePlan.platformFeeShannons.toString(),
    netDistributableShannons: samplePlan.netDistributableShannons.toString(),
    createdAt: '2026-12-18T09:12:00.000Z',
    legs: [
      {
        id: 'ord_sample_001_leg_1',
        collaboratorId: samplePlan.allocations[0].collaboratorId,
        name: samplePlan.allocations[0].name,
        role: samplePlan.allocations[0].role,
        pubkey: samplePlan.allocations[0].pubkey,
        bps: samplePlan.allocations[0].bps,
        amountShannons: samplePlan.allocations[0].amountShannons.toString(),
        status: 'settled',
        paymentHash: '0x19e4b2c7d8a3f05196c2e4a8b7d1f3059a2c4e6b8d0f1a3c5e7b9d1f3a5c7e90',
        paymentPreimage: '0x71a2b3c4d5e6f708192a3b4c5d6e7f8091a2b3c4d5e6f708192a3b4c5d6e7f80',
        feeShannons: '9850000',
        customRecords: encodeSplitCustomRecords({
          releaseId: lagosRelease.id,
          orderId: 'ord_sample_001',
          role: 'Lead Producer',
          bps: 5000,
        }),
        attempts: 1,
        lastError: null,
        updatedAt: '2026-12-18T09:12:01.000Z',
      },
      {
        id: 'ord_sample_001_leg_2',
        collaboratorId: samplePlan.allocations[1].collaboratorId,
        name: samplePlan.allocations[1].name,
        role: samplePlan.allocations[1].role,
        pubkey: samplePlan.allocations[1].pubkey,
        bps: samplePlan.allocations[1].bps,
        amountShannons: samplePlan.allocations[1].amountShannons.toString(),
        status: 'settled',
        paymentHash: '0x28f5c3d8e9b40162a7d3f5b9c8e20416ab3d5f7c9e102b4d6f8c0e2a4b6d8f01',
        paymentPreimage: '0x82b3c4d5e6f708192a3b4c5d6e7f8091a2b3c4d5e6f708192a3b4c5d6e7f8091',
        feeShannons: '5910000',
        customRecords: encodeSplitCustomRecords({
          releaseId: lagosRelease.id,
          orderId: 'ord_sample_001',
          role: 'Vocalist',
          bps: 3000,
        }),
        attempts: 1,
        lastError: null,
        updatedAt: '2026-12-18T09:12:01.000Z',
      },
      {
        id: 'ord_sample_001_leg_3',
        collaboratorId: samplePlan.allocations[2].collaboratorId,
        name: samplePlan.allocations[2].name,
        role: samplePlan.allocations[2].role,
        pubkey: samplePlan.allocations[2].pubkey,
        bps: samplePlan.allocations[2].bps,
        amountShannons: samplePlan.allocations[2].amountShannons.toString(),
        status: 'queued_offline',
        paymentHash: null,
        paymentPreimage: null,
        feeShannons: '0',
        customRecords: encodeSplitCustomRecords({
          releaseId: lagosRelease.id,
          orderId: 'ord_sample_001',
          role: 'Mix Engineer',
          bps: 2000,
        }),
        attempts: 1,
        lastError: 'Peer node offline during checkout. Click Retry Payout once node is online.',
        updatedAt: '2026-12-18T09:12:02.000Z',
      },
    ],
  };

  const jakartaPlan = computeSplitPlan(8_000_000_000n, jakartaCollabs, PLATFORM_FEE_BPS);
  const sampleOrder2: LicenseOrder = {
    id: 'ord_sample_002',
    certificateCode: 'CS-4B91',
    releaseId: jakartaRelease.id,
    releaseTitle: jakartaRelease.title,
    tierId: 'tier_indie',
    tierName: 'Indie Producer Pack',
    rightsSummary: jakartaRelease.tiers[0].rightsSummary,
    assetSha256: jakartaRelease.assetSha256,
    licenseeName: 'Budi Santoso (Sample Buyer)',
    licenseeProject: 'Bandung Coffee Beats',
    mode: 'sandbox',
    buyerInvoiceAddress: 'fibt180000000001p4b91e72c6d0a83f519e2c4b7a0d6f8315c2e9b4a7d106f8e3sandbox',
    buyerPaymentHash: '0x4b91e72c6d0a83f519e2c4b7a0d6f8315c2e9b4a7d106f8e3a5c2b9d7e14f602',
    grossShannons: jakartaPlan.grossShannons.toString(),
    platformFeeShannons: jakartaPlan.platformFeeShannons.toString(),
    netDistributableShannons: jakartaPlan.netDistributableShannons.toString(),
    createdAt: '2026-12-17T16:45:00.000Z',
    legs: jakartaPlan.allocations.map((alloc, idx) => ({
      id: `ord_sample_002_leg_${idx + 1}`,
      collaboratorId: alloc.collaboratorId,
      name: alloc.name,
      role: alloc.role,
      pubkey: alloc.pubkey,
      bps: alloc.bps,
      amountShannons: alloc.amountShannons.toString(),
      status: 'settled',
      paymentHash: `0x${(idx + 5).toString(16)}a4c8e1b9d2f0375681a9c3e5f7b2d4068a1c3e5f7b9d103579bdf02468ace1`,
      paymentPreimage: `0x${(idx + 9).toString(16)}b5d9f2c0e3a1486792b0d4f6a8c3e5179b2d4f6a8c0e21468ace03579bdf24`,
      feeShannons: (alloc.amountShannons / 1000n).toString(),
      customRecords: encodeSplitCustomRecords({
        releaseId: jakartaRelease.id,
        orderId: 'ord_sample_002',
        role: alloc.role,
        bps: alloc.bps,
      }),
      attempts: 1,
      lastError: null,
      updatedAt: '2026-12-17T16:45:01.000Z',
    })),
  };

  return {
    version: 1,
    mode: 'sandbox',
    rpcUrl: 'http://127.0.0.1:8227',
    simulatedOfflinePubkeys: [],
    releases: [lagosRelease, jakartaRelease, pixelRelease],
    orders: [sampleOrder1, sampleOrder2],
  };
}

export function loadState(): CutSheetState {
  if (typeof window === 'undefined') {
    return createInitialState();
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialState();
    const parsed = JSON.parse(raw) as Partial<CutSheetState>;
    if (parsed.version !== 1 || !Array.isArray(parsed.releases) || !Array.isArray(parsed.orders)) {
      return createInitialState();
    }
    return {
      version: 1,
      mode: parsed.mode === 'live' ? 'live' : 'sandbox',
      rpcUrl: typeof parsed.rpcUrl === 'string' && parsed.rpcUrl ? parsed.rpcUrl : 'http://127.0.0.1:8227',
      simulatedOfflinePubkeys: Array.isArray(parsed.simulatedOfflinePubkeys)
        ? parsed.simulatedOfflinePubkeys
        : [],
      releases: parsed.releases,
      orders: parsed.orders,
    };
  } catch {
    return createInitialState();
  }
}

export function saveState(state: CutSheetState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore quota failures cleanly
  }
}

export function buildLedgerCsv(orders: LicenseOrder[]): string {
  const header = [
    'order_id',
    'certificate_code',
    'release_title',
    'tier',
    'licensee',
    'mode',
    'collaborator',
    'role',
    'bps',
    'amount_shannons',
    'status',
    'payment_hash',
    'attempts',
    'updated_at',
  ];
  const escape = (v: string | number | null) => {
    const str = String(v ?? '');
    return /[",\n]/.test(str) ? `"${str.replace(/"/g, '""')}"` : str;
  };
  const rows: string[] = [header.join(',')];
  for (const order of orders) {
    for (const leg of order.legs) {
      rows.push(
        [
          order.id,
          order.certificateCode,
          order.releaseTitle,
          order.tierName,
          order.licenseeName,
          order.mode,
          leg.name,
          leg.role,
          leg.bps,
          leg.amountShannons,
          leg.status,
          leg.paymentHash ?? '',
          leg.attempts,
          leg.updatedAt,
        ]
          .map(escape)
          .join(',')
      );
    }
  }
  return rows.join('\n');
}
