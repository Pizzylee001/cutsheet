import { useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { Plus, Trash2, Upload, Route, CheckCircle2, AlertTriangle } from 'lucide-react';
import { SplitAllocationBar } from '../components/SplitAllocationBar';
import {
  PLATFORM_FEE_BPS,
  ckbToShannons,
  computeSplitPlan,
  formatShannonsAsCkb,
  validateSplitSheet,
  type CollaboratorSplit,
} from '../lib/splitEngine';
import { hashBytesSha256, hashTextSha256 } from '../lib/cryptoHash';
import type { DryRunSummary, FiberAdapter } from '../lib/fiberRpc';
import type { LicenseTier, StudioRelease } from '../lib/store';

interface NewReleasePageProps {
  adapter: FiberAdapter;
  onCreateRelease: (release: StudioRelease) => void;
  onNavigate: (path: string) => void;
}

const DEFAULT_COLLABS: CollaboratorSplit[] = [
  {
    id: 'new_c1',
    name: 'Lead Producer',
    role: 'Producer',
    bps: 5000,
    pubkey: '02a14f8c9012b73e4d5561c82a9034f1e2d3c4b5a69788796a5b4c3d2e1f0a1b2c',
  },
  {
    id: 'new_c2',
    name: 'Featured Vocalist',
    role: 'Vocalist',
    bps: 3000,
    pubkey: '03b25e9d0123c84f5e6672d93b014502f3e4d5c6b7a8998a7b6c5d4e3f2a1b2c3d',
  },
  {
    id: 'new_c3',
    name: 'Mix Engineer',
    role: 'Mix & Master',
    bps: 2000,
    pubkey: '02c36fae1234d9506f7783ea4c12561304f5e6d7c8b9aa9b8c7d6e5f4a3b2c3d4e',
  },
];

export function NewReleasePage({ adapter, onCreateRelease, onNavigate }: NewReleasePageProps) {
  const [title, setTitle] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [category, setCategory] = useState('Afrobeats Stems');
  const [audioPreset, setAudioPreset] = useState<'afrobeats' | 'lofi' | 'synth'>('afrobeats');
  const [assetFileName, setAssetFileName] = useState('studio-master-pack.zip');
  const [assetSha256, setAssetSha256] = useState('');
  const [hashing, setHashing] = useState(false);

  const [collaborators, setCollaborators] = useState<CollaboratorSplit[]>(DEFAULT_COLLABS);
  const [standardPriceCkb, setStandardPriceCkb] = useState('150');
  const [commercialPriceCkb, setCommercialPriceCkb] = useState('450');

  const [dryRunLoading, setDryRunLoading] = useState(false);
  const [dryRunResults, setDryRunResults] = useState<Record<string, DryRunSummary>>({});
  const [formErrors, setFormErrors] = useState<string[]>([]);
  const errorSummaryRef = useRef<HTMLDivElement | null>(null);

  const validation = validateSplitSheet(collaborators);
  const bpsDelta = 10000 - validation.totalBps;

  let previewPlan = null;
  try {
    if (validation.ok && Number(standardPriceCkb) > 0) {
      previewPlan = computeSplitPlan(ckbToShannons(standardPriceCkb), collaborators, PLATFORM_FEE_BPS);
    }
  } catch {
    previewPlan = null;
  }

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setHashing(true);
    try {
      const buffer = await file.arrayBuffer();
      const digest = await hashBytesSha256(buffer);
      setAssetFileName(file.name);
      setAssetSha256(digest);
    } finally {
      setHashing(false);
    }
  };

  const addCollaborator = () => {
    const id = `col_${Date.now()}_${collaborators.length + 1}`;
    const tail = (collaborators.length + 11).toString(16).padStart(2, '0');
    setCollaborators((prev) => [
      ...prev,
      {
        id,
        name: '',
        role: 'Collaborator',
        bps: Math.max(0, 10000 - prev.reduce((s, c) => s + c.bps, 0)),
        pubkey: `02${tail.repeat(32)}`,
      },
    ]);
  };

  const updateCollaborator = (id: string, patch: Partial<CollaboratorSplit>) => {
    setCollaborators((prev) => prev.map((c) => (c.id === id ? { ...c, ...patch } : c)));
  };

  const removeCollaborator = (id: string) => {
    if (collaborators.length <= 1) return;
    setCollaborators((prev) => prev.filter((c) => c.id !== id));
  };

  const runRoutePreflight = async () => {
    if (!validation.ok) {
      setFormErrors(validation.errors);
      errorSummaryRef.current?.focus();
      return;
    }
    setDryRunLoading(true);
    setFormErrors([]);
    try {
      const probeAmount = ckbToShannons('1');
      const entries = await Promise.all(
        collaborators.map(async (c) => {
          const result = await adapter.dryRunRoute({
            targetPubkey: c.pubkey,
            amountShannons: probeAmount,
          });
          return [c.id, result] as const;
        })
      );
      setDryRunResults(Object.fromEntries(entries));
    } finally {
      setDryRunLoading(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const errs: string[] = [];

    if (!title.trim()) errs.push('Release title is required.');
    if (!subtitle.trim()) errs.push('Release deliverable summary is required.');
    if (!validation.ok) errs.push(...validation.errors);

    let stdShannons = 0n;
    let comShannons = 0n;
    try {
      stdShannons = ckbToShannons(standardPriceCkb);
      if (stdShannons <= 0n) errs.push('Standard license price must be greater than 0 CKB.');
    } catch {
      errs.push('Standard license price must be a valid CKB number (up to 8 decimals).');
    }
    try {
      comShannons = ckbToShannons(commercialPriceCkb);
      if (comShannons <= stdShannons) {
        errs.push('Commercial sync price must be higher than the standard lease price.');
      }
    } catch {
      errs.push('Commercial sync price must be a valid CKB number.');
    }

    if (errs.length > 0) {
      setFormErrors(errs);
      setTimeout(() => errorSummaryRef.current?.focus(), 0);
      return;
    }

    const digest =
      assetSha256 || (await hashTextSha256(`${title.trim()}:${assetFileName}:${Date.now()}`));

    const tiers: LicenseTier[] = [
      {
        id: 'tier_standard',
        name: 'WAV + Trackout Stems',
        priceCkb: standardPriceCkb.trim(),
        rightsSummary: 'Commercial streaming release up to 500,000 plays with full trackout stems.',
        deliverableFormat: `${assetFileName} + Verifiable Split Certificate`,
      },
      {
        id: 'tier_commercial',
        name: 'Commercial Sync License',
        priceCkb: commercialPriceCkb.trim(),
        rightsSummary: 'Unlimited streaming, broadcast clearance, and Content ID proof.',
        deliverableFormat: `${assetFileName} + Full Sync Split Certificate`,
      },
    ];

    const newRelease: StudioRelease = {
      id: `rel_${Date.now().toString(36)}`,
      title: title.trim(),
      subtitle: subtitle.trim(),
      genreOrCategory: category,
      assetFileName,
      assetSha256: digest,
      audioPreset,
      isSample: false,
      createdAt: new Date().toISOString(),
      collaborators: collaborators.map((c) => ({
        ...c,
        name: c.name.trim(),
        role: c.role.trim(),
        pubkey: c.pubkey.trim().toLowerCase(),
      })),
      tiers,
    };

    onCreateRelease(newRelease);
    onNavigate(`/releases/${newRelease.id}`);
  };

  return (
    <div>
      <header className="page-header">
        <div>
          <h1>Publish a Split-Sheet Release</h1>
          <p className="lead" style={{ marginBottom: 0 }}>
            Bind a real SHA-256 asset fingerprint to an exact 10,000-BPS collaborator sheet and
            verify Fiber routes before buyers check out.
          </p>
        </div>
        <button
          type="button"
          className="btn btn-secondary"
          onClick={runRoutePreflight}
          disabled={dryRunLoading}
        >
          <Route size={16} strokeWidth={1.75} aria-hidden="true" />
          <span>{dryRunLoading ? 'Checking Routes…' : 'Dry-Run Fiber Routes'}</span>
        </button>
      </header>

      <form onSubmit={handleSubmit} noValidate className="workbench-split">
        <div>
          {formErrors.length > 0 ? (
            <div
              ref={errorSummaryRef}
              tabIndex={-1}
              role="alert"
              className="callout-error"
              aria-label="Form validation errors"
            >
              <strong style={{ display: 'block', marginBottom: '6px' }}>
                Fix {formErrors.length} {formErrors.length === 1 ? 'issue' : 'issues'} before publishing
              </strong>
              <ul style={{ margin: 0, paddingLeft: '20px' }}>
                {formErrors.map((err, idx) => (
                  <li key={idx}>{err}</li>
                ))}
              </ul>
            </div>
          ) : null}

          <section className="workbench-panel" style={{ marginBottom: '24px' }}>
            <h2 className="h3" style={{ marginBottom: '16px' }}>
              Release Metadata and Asset Hash
            </h2>

            <div className="field-group">
              <label htmlFor="rel-title" className="field-label">
                Release Title *
              </label>
              <input
                id="rel-title"
                name="title"
                type="text"
                className="input"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Accra Rain Afrobeats Stems…"
                autoComplete="off"
                required
              />
            </div>

            <div className="field-group">
              <label htmlFor="rel-subtitle" className="field-label">
                Deliverable Summary *
              </label>
              <input
                id="rel-subtitle"
                name="subtitle"
                type="text"
                className="input"
                value={subtitle}
                onChange={(e) => setSubtitle(e.target.value)}
                placeholder="24-bit WAV Master + 10 Isolated Stems…"
                autoComplete="off"
                required
              />
            </div>

            <div className="form-grid-2">
              <div className="field-group">
                <label htmlFor="rel-category" className="field-label">
                  Catalog Category
                </label>
                <select
                  id="rel-category"
                  className="select"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                >
                  <option value="Afrobeats Stems">Afrobeats Stems</option>
                  <option value="Sample Pack">Sample Pack</option>
                  <option value="Game Audio">Game Audio</option>
                  <option value="Sound Design">Sound Design</option>
                </select>
              </div>

              <div className="field-group">
                <label htmlFor="rel-preview" className="field-label">
                  Built-In Audio Preview Loop
                </label>
                <select
                  id="rel-preview"
                  className="select"
                  value={audioPreset}
                  onChange={(e) => setAudioPreset(e.target.value as 'afrobeats' | 'lofi' | 'synth')}
                >
                  <option value="afrobeats">Afrobeats Groove (108 BPM)</option>
                  <option value="lofi">Lo-Fi Rhodes Loop (84 BPM)</option>
                  <option value="synth">Game Synth Arp (124 BPM)</option>
                </select>
              </div>
            </div>

            <div className="field-group" style={{ marginBottom: 0 }}>
              <label htmlFor="rel-file" className="field-label">
                Hash Your Local Deliverable File (SHA-256 computed in browser)
              </label>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
                <label
                  htmlFor="rel-file"
                  className="btn btn-ghost btn-sm"
                  style={{ cursor: 'pointer' }}
                >
                  <Upload size={15} strokeWidth={1.75} aria-hidden="true" />
                  <span>{hashing ? 'Hashing File…' : 'Choose Audio or ZIP File'}</span>
                </label>
                <input
                  id="rel-file"
                  type="file"
                  onChange={handleFileChange}
                  style={{ position: 'absolute', width: '1px', height: '1px', opacity: 0 }}
                />
                <span className="mono" style={{ fontSize: '13px', color: 'var(--ink-secondary)' }}>
                  {assetFileName}
                </span>
              </div>
              <span className="field-helper">
                {assetSha256
                  ? `Verified SHA-256: ${assetSha256}`
                  : 'Optional: pick any local file to embed its exact SHA-256 digest into issued license certificates. File bytes never leave your browser.'}
              </span>
            </div>
          </section>

          <section className="workbench-panel" style={{ marginBottom: '24px' }}>
            <div className="sheet-head" style={{ alignItems: 'center' }}>
              <h2 className="h3">Collaborator Split Sheet (10,000 BPS)</h2>
              <span
                className={`status-badge ${
                  bpsDelta === 0 ? 'status-settled' : 'status-error'
                }`}
              >
                {bpsDelta === 0
                  ? '10,000 / 10,000 BPS'
                  : bpsDelta > 0
                  ? `${bpsDelta} BPS unallocated`
                  : `${Math.abs(bpsDelta)} BPS over limit`}
              </span>
            </div>

            <div style={{ marginBottom: '18px' }}>
              <SplitAllocationBar collaborators={collaborators} />
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              {collaborators.map((c, idx) => {
                const route = dryRunResults[c.id];
                return (
                  <div
                    key={c.id}
                    style={{
                      padding: '14px',
                      border: '1px solid var(--border-rule)',
                      borderRadius: '4px',
                      background: 'var(--bg-wash)',
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        marginBottom: '10px',
                      }}
                    >
                      <strong style={{ fontSize: '14px' }}>
                        Collaborator {idx + 1} {idx === 0 ? '(receives integer remainder)' : ''}
                      </strong>
                      {collaborators.length > 1 ? (
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm"
                          onClick={() => removeCollaborator(c.id)}
                          aria-label={`Remove collaborator ${c.name || idx + 1}`}
                        >
                          <Trash2 size={14} strokeWidth={1.75} aria-hidden="true" />
                          <span>Remove</span>
                        </button>
                      ) : null}
                    </div>

                    <div className="form-grid-2">
                      <div className="field-group">
                        <label htmlFor={`cname-${c.id}`} className="field-label">
                          Name *
                        </label>
                        <input
                          id={`cname-${c.id}`}
                          type="text"
                          className="input"
                          value={c.name}
                          onChange={(e) => updateCollaborator(c.id, { name: e.target.value })}
                          placeholder="Tunde A.…"
                        />
                      </div>

                      <div className="field-group">
                        <label htmlFor={`crole-${c.id}`} className="field-label">
                          Studio Role *
                        </label>
                        <input
                          id={`crole-${c.id}`}
                          type="text"
                          className="input"
                          value={c.role}
                          onChange={(e) => updateCollaborator(c.id, { role: e.target.value })}
                          placeholder="Lead Producer…"
                        />
                      </div>
                    </div>

                    <div className="form-grid-2">
                      <div className="field-group" style={{ marginBottom: 0 }}>
                        <label htmlFor={`cbps-${c.id}`} className="field-label">
                          Share (Basis Points, 100 = 1%) *
                        </label>
                        <input
                          id={`cbps-${c.id}`}
                          type="number"
                          inputMode="numeric"
                          min={1}
                          max={10000}
                          step={1}
                          className="input mono"
                          value={c.bps}
                          onChange={(e) =>
                            updateCollaborator(c.id, { bps: Math.max(0, Number.parseInt(e.target.value || '0', 10)) })
                          }
                        />
                      </div>

                      <div className="field-group" style={{ marginBottom: 0 }}>
                        <label htmlFor={`cpub-${c.id}`} className="field-label">
                          Fiber Node Pubkey (66 hex chars) *
                        </label>
                        <input
                          id={`cpub-${c.id}`}
                          type="text"
                          className="input mono"
                          spellCheck={false}
                          autoComplete="off"
                          value={c.pubkey}
                          onChange={(e) => updateCollaborator(c.id, { pubkey: e.target.value })}
                          placeholder="02a14f…"
                        />
                      </div>
                    </div>

                    {route ? (
                      <div
                        style={{
                          marginTop: '10px',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '8px',
                          fontSize: '13px',
                        }}
                      >
                        {route.routable ? (
                          <>
                            <CheckCircle2 size={15} strokeWidth={1.75} color="#0C6B4E" aria-hidden="true" />
                            <span>
                              Route ready ({route.hops} {route.hops === 1 ? 'hop' : 'hops'}, est. fee{' '}
                              <span className="mono">{route.estimatedFeeShannons.toString()}</span> Shannons)
                            </span>
                          </>
                        ) : (
                          <>
                            <AlertTriangle size={15} strokeWidth={1.75} color="#8A4F00" aria-hidden="true" />
                            <span style={{ color: 'var(--status-queued-text)' }}>
                              {route.reason || 'Node offline; payouts will queue for retry.'}
                            </span>
                          </>
                        )}
                      </div>
                    ) : null}
                  </div>
                );
              })}
            </div>

            <div style={{ marginTop: '14px' }}>
              <button type="button" className="btn btn-ghost btn-sm" onClick={addCollaborator}>
                <Plus size={15} strokeWidth={1.75} aria-hidden="true" />
                <span>Add Collaborator</span>
              </button>
            </div>
          </section>

          <section className="workbench-panel">
            <h2 className="h3" style={{ marginBottom: '16px' }}>
              License Tier Pricing (CKB Testnet)
            </h2>
            <div className="form-grid-2">
              <div className="field-group" style={{ marginBottom: 0 }}>
                <label htmlFor="price-std" className="field-label">
                  WAV + Stems Lease (CKB) *
                </label>
                <input
                  id="price-std"
                  type="text"
                  inputMode="decimal"
                  className="input mono"
                  value={standardPriceCkb}
                  onChange={(e) => setStandardPriceCkb(e.target.value)}
                  placeholder="150…"
                />
              </div>
              <div className="field-group" style={{ marginBottom: 0 }}>
                <label htmlFor="price-com" className="field-label">
                  Commercial Sync License (CKB) *
                </label>
                <input
                  id="price-com"
                  type="text"
                  inputMode="decimal"
                  className="input mono"
                  value={commercialPriceCkb}
                  onChange={(e) => setCommercialPriceCkb(e.target.value)}
                  placeholder="450…"
                />
              </div>
            </div>
          </section>
        </div>

        <aside className="artifact-sheet" aria-label="Live integer-Shannon split conservation preview">
          <div className="sheet-head">
            <h2 className="h3">Conservation Preview</h2>
            <span className="sheet-amount">{standardPriceCkb || '0'} CKB</span>
          </div>

          {previewPlan ? (
            <>
              <p className="field-helper" style={{ marginTop: 0, marginBottom: '14px' }}>
                Exact integer-Shannon split for the WAV + Stems tier (1.50% routing fee).
              </p>

              <ul className="leg-list">
                {previewPlan.allocations.map((alloc) => (
                  <li key={alloc.collaboratorId} className="leg-row">
                    <div>
                      <div style={{ fontWeight: 700 }}>{alloc.name}</div>
                      <div style={{ fontSize: '12px', color: 'var(--ink-muted)' }}>
                        {alloc.role} · {(alloc.bps / 100).toFixed(2)}%
                      </div>
                    </div>
                    <div className="mono" style={{ textAlign: 'right', fontSize: '13px' }}>
                      <div>{formatShannonsAsCkb(alloc.amountShannons)} CKB</div>
                      <div style={{ fontSize: '11px', color: 'var(--ink-muted)' }}>
                        {alloc.amountShannons.toString()} sh
                      </div>
                    </div>
                    <span className="status-badge status-settled">Exact</span>
                  </li>
                ))}
              </ul>

              <div
                style={{
                  marginTop: '14px',
                  paddingTop: '12px',
                  borderTop: '1px solid var(--border-rule)',
                  fontSize: '13px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '6px',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span>Platform Routing Fee (150 BPS)</span>
                  <span className="mono">
                    {formatShannonsAsCkb(previewPlan.platformFeeShannons)} CKB
                  </span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700 }}>
                  <span>Total Conserved</span>
                  <span className="mono">
                    {formatShannonsAsCkb(previewPlan.grossShannons)} CKB (0 drift)
                  </span>
                </div>
              </div>
            </>
          ) : (
            <div className="callout-notice">
              Adjust collaborator shares to equal exactly 10,000 BPS with valid 66-character Fiber
              pubkeys to verify exact Shannon conservation.
            </div>
          )}

          <div style={{ marginTop: '20px' }}>
            <button type="submit" className="btn btn-primary" style={{ width: '100%' }}>
              Publish Release Storefront
            </button>
          </div>
        </aside>
      </form>
    </div>
  );
}
