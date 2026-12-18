export const SHANNONS_PER_CKB = 100_000_000n;
export const TOTAL_BPS = 10_000;
export const PLATFORM_FEE_BPS = 150; // 1.50% platform routing fee

export interface CollaboratorSplit {
  id: string;
  name: string;
  role: string;
  bps: number;
  pubkey: string;
}

export interface SplitValidationResult {
  ok: boolean;
  totalBps: number;
  errors: string[];
}

export interface CollaboratorAllocation {
  collaboratorId: string;
  name: string;
  role: string;
  pubkey: string;
  bps: number;
  amountShannons: bigint;
}

export interface SplitPlan {
  grossShannons: bigint;
  platformFeeBps: number;
  platformFeeShannons: bigint;
  netDistributableShannons: bigint;
  allocations: CollaboratorAllocation[];
  remainderShannons: bigint;
}

const COMPRESSED_SECP256K1_RE = /^(02|03)[0-9a-fA-F]{64}$/;

export function isValidFiberPubkey(pubkey: string): boolean {
  const normalized = pubkey.trim().replace(/^0x/i, '');
  return COMPRESSED_SECP256K1_RE.test(normalized);
}

export function normalizePubkey(pubkey: string): string {
  return pubkey.trim().replace(/^0x/i, '').toLowerCase();
}

export function ckbToShannons(input: string | number): bigint {
  const raw = String(input).trim();
  if (!/^\d+(\.\d{1,8})?$/.test(raw)) {
    throw new Error(`Invalid CKB amount: "${raw}". Use up to 8 decimal places.`);
  }
  const [wholePart, fracPart = ''] = raw.split('.');
  const paddedFrac = fracPart.padEnd(8, '0');
  return BigInt(wholePart) * SHANNONS_PER_CKB + BigInt(paddedFrac);
}

export function formatShannonsAsCkb(shannons: bigint, decimals = 2): string {
  const negative = shannons < 0n;
  const abs = negative ? -shannons : shannons;
  const whole = abs / SHANNONS_PER_CKB;
  const frac = abs % SHANNONS_PER_CKB;
  const fullFrac = frac.toString().padStart(8, '0');
  const shownFrac = decimals <= 0 ? '' : `.${fullFrac.slice(0, Math.min(8, decimals))}`;
  const formattedWhole = whole.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return `${negative ? '-' : ''}${formattedWhole}${shownFrac}`;
}

export function validateSplitSheet(collaborators: CollaboratorSplit[]): SplitValidationResult {
  const errors: string[] = [];

  if (!collaborators || collaborators.length === 0) {
    return { ok: false, totalBps: 0, errors: ['Add at least one collaborator to the split sheet.'] };
  }

  let totalBps = 0;
  const seenPubkeys = new Set<string>();

  for (let i = 0; i < collaborators.length; i += 1) {
    const c = collaborators[i];
    const label = c.name.trim() || `Collaborator #${i + 1}`;

    if (!c.name.trim()) {
      errors.push(`Row ${i + 1}: collaborator name is required.`);
    }
    if (!c.role.trim()) {
      errors.push(`${label}: studio role is required.`);
    }
    if (!Number.isInteger(c.bps) || c.bps <= 0 || c.bps > TOTAL_BPS) {
      errors.push(`${label}: basis points must be a whole integer between 1 and 10,000.`);
    } else {
      totalBps += c.bps;
    }

    if (!isValidFiberPubkey(c.pubkey)) {
      errors.push(`${label}: Fiber node pubkey must be a 66-character compressed secp256k1 hex key (starting with 02 or 03).`);
    } else {
      const norm = normalizePubkey(c.pubkey);
      if (seenPubkeys.has(norm)) {
        errors.push(`${label}: duplicate Fiber pubkey detected across collaborators.`);
      }
      seenPubkeys.add(norm);
    }
  }

  if (totalBps !== TOTAL_BPS) {
    errors.push(`Split shares sum to ${totalBps.toLocaleString()} BPS; they must equal exactly 10,000 BPS (100.00%).`);
  }

  return { ok: errors.length === 0, totalBps, errors };
}

/**
 * Conserves every single Shannon using integer floor division for fees and collaborator shares,
 * assigning any indivisible integer remainder deterministically to the first (lead) collaborator
 * so platformFeeShannons + sum(allocations) === grossShannons holds for every positive bigint.
 */
export function computeSplitPlan(
  grossShannons: bigint,
  collaborators: CollaboratorSplit[],
  platformFeeBps: number = PLATFORM_FEE_BPS
): SplitPlan {
  if (grossShannons <= 0n) {
    throw new Error('Gross settlement amount must be greater than 0 Shannons.');
  }
  const validation = validateSplitSheet(collaborators);
  if (!validation.ok) {
    throw new Error(validation.errors[0]);
  }
  if (!Number.isInteger(platformFeeBps) || platformFeeBps < 0 || platformFeeBps >= TOTAL_BPS) {
    throw new Error('Platform fee BPS must be an integer between 0 and 9,999.');
  }

  const platformFeeShannons = (grossShannons * BigInt(platformFeeBps)) / BigInt(TOTAL_BPS);
  const netDistributableShannons = grossShannons - platformFeeShannons;

  let distributed = 0n;
  const allocations: CollaboratorAllocation[] = collaborators.map((c) => {
    const share = (netDistributableShannons * BigInt(c.bps)) / BigInt(TOTAL_BPS);
    distributed += share;
    return {
      collaboratorId: c.id,
      name: c.name.trim(),
      role: c.role.trim(),
      pubkey: normalizePubkey(c.pubkey),
      bps: c.bps,
      amountShannons: share,
    };
  });

  const remainderShannons = netDistributableShannons - distributed;
  if (remainderShannons > 0n && allocations.length > 0) {
    allocations[0] = {
      ...allocations[0],
      amountShannons: allocations[0].amountShannons + remainderShannons,
    };
  }

  return {
    grossShannons,
    platformFeeBps,
    platformFeeShannons,
    netDistributableShannons,
    allocations,
    remainderShannons,
  };
}

function utf8ToHex(value: string): string {
  const bytes = new TextEncoder().encode(value);
  let out = '0x';
  for (let i = 0; i < bytes.length; i += 1) {
    out += bytes[i].toString(16).padStart(2, '0');
  }
  return out;
}

/**
 * Encodes CutSheet royalty attribution into Fiber send_payment custom_records TLV entries.
 * Fiber enforces a 2,048-byte total limit across custom_records values.
 */
export function encodeSplitCustomRecords(meta: {
  releaseId: string;
  orderId: string;
  role: string;
  bps: number;
}): Record<string, string> {
  const records: Record<string, string> = {
    '0x1': utf8ToHex(meta.releaseId.slice(0, 64)),
    '0x2': utf8ToHex(meta.orderId.slice(0, 64)),
    '0x3': utf8ToHex(meta.role.slice(0, 64)),
    '0x4': utf8ToHex(String(meta.bps)),
  };

  const totalBytes = Object.values(records).reduce((sum, hex) => sum + (hex.length - 2) / 2, 0);
  if (totalBytes > 2048) {
    throw new Error('Encoded custom_records exceed Fiber 2,048-byte TLV limit.');
  }
  return records;
}
