import { useEffect, useMemo, useState, type FormEvent, type MouseEvent } from 'react';
import {
  Play,
  Square,
  Copy,
  Check,
  CheckCircle2,
  Clock,
  ExternalLink,
  AlertTriangle,
} from 'lucide-react';
import { SplitAllocationBar } from '../components/SplitAllocationBar';
import { playStemPreview, stopStemPreview } from '../lib/audioPreview';
import { buildInvoiceMatrix } from '../lib/cryptoHash';
import {
  PLATFORM_FEE_BPS,
  ckbToShannons,
  computeSplitPlan,
  formatShannonsAsCkb,
} from '../lib/splitEngine';
import {
  executeSplitFanout,
  type FiberAdapter,
  type InvoiceCreated,
} from '../lib/fiberRpc';
import type { LicenseOrder, StudioRelease } from '../lib/store';

interface ReleaseStorefrontPageProps {
  release: StudioRelease | undefined;
  adapter: FiberAdapter;
  simulatedOfflinePubkeys: string[];
  onToggleOfflinePubkey: (pubkey: string) => void;
  onOrderCompleted: (order: LicenseOrder) => void;
  onNavigate: (path: string) => void;
  onToast: (message: string) => void;
}

const WAVE_HEIGHTS = [
  32, 54, 76, 48, 88, 62, 40, 95, 72, 50, 84, 60, 36, 78, 92, 56, 44, 82, 68, 42, 74, 58, 38, 66,
];

export function ReleaseStorefrontPage({
  release,
  adapter,
  simulatedOfflinePubkeys,
  onToggleOfflinePubkey,
  onOrderCompleted,
  onNavigate,
  onToast,
}: ReleaseStorefrontPageProps) {
  const [selectedTierId, setSelectedTierId] = useState(release?.tiers[1]?.id ?? release?.tiers[0]?.id ?? '');
  const [licenseeName, setLicenseeName] = useState('');
  const [licenseeProject, setLicenseeProject] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  const [playing, setPlaying] = useState(false);
  const [playProgress, setPlayProgress] = useState(0);

  const [creatingInvoice, setCreatingInvoice] = useState(false);
  const [activeInvoice, setActiveInvoice] = useState<InvoiceCreated | null>(null);
  const [copiedInvoice, setCopiedInvoice] = useState(false);

  const [settling, setSettling] = useState(false);
  const [completedOrder, setCompletedOrder] = useState<LicenseOrder | null>(null);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);

  useEffect(() => {
    setSelectedTierId(release?.tiers[1]?.id ?? release?.tiers[0]?.id ?? '');
    setActiveInvoice(null);
    setCompletedOrder(null);
    setCheckoutError(null);
    return () => stopStemPreview();
  }, [release?.id]);

  const activeTier = useMemo(
    () => release?.tiers.find((t) => t.id === selectedTierId) ?? release?.tiers[0],
    [release, selectedTierId]
  );

  const splitPlan = useMemo(() => {
    if (!release || !activeTier) return null;
    try {
      return computeSplitPlan(
        ckbToShannons(activeTier.priceCkb),
        release.collaborators,
        PLATFORM_FEE_BPS
      );
    } catch {
      return null;
    }
  }, [release, activeTier]);

  const invoiceMatrix = useMemo(
    () => (activeInvoice ? buildInvoiceMatrix(activeInvoice.invoiceAddress) : null),
    [activeInvoice]
  );

  const handleLink = (path: string) => (e: MouseEvent<HTMLAnchorElement>) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
    e.preventDefault();
    onNavigate(path);
  };

  if (!release || !activeTier || !splitPlan) {
    return (
      <div className="section-block">
        <div className="empty-state">
          <h1 className="h2" style={{ marginBottom: '10px' }}>
            Release not found
          </h1>
          <p className="lead" style={{ marginBottom: '20px' }}>
            This release ID does not exist in your local studio catalog. Return to the catalog to
            open an active release or publish a new split sheet.
          </p>
          <a href="/" className="btn btn-primary" onClick={handleLink('/')}>
            Return to Catalog
          </a>
        </div>
      </div>
    );
  }

  const togglePlay = () => {
    if (playing) {
      stopStemPreview();
      setPlaying(false);
      setPlayProgress(0);
      return;
    }
    setPlaying(true);
    playStemPreview(
      release.audioPreset,
      (ratio) => setPlayProgress(ratio),
      () => {
        setPlaying(false);
        setPlayProgress(0);
      }
    );
  };

  const handleCreateInvoice = async (e: FormEvent) => {
    e.preventDefault();
    if (!licenseeName.trim()) {
      setFormError('Enter the licensee artist, producer, or studio name for the certificate.');
      return;
    }
    setFormError(null);
    setCheckoutError(null);
    setCreatingInvoice(true);
    try {
      const inv = await adapter.createInvoice({
        amountShannons: splitPlan.grossShannons,
        description: `CutSheet ${release.title} (${activeTier.name}) for ${licenseeName.trim()}`,
        expirySeconds: 3600,
      });
      setActiveInvoice(inv);
      setCompletedOrder(null);
    } catch (err) {
      setCheckoutError(
        err instanceof Error
          ? `${err.message}. Verify your local fnn RPC or switch to Sandbox Mode in the top bar.`
          : 'Failed to create Fiber invoice.'
      );
    } finally {
      setCreatingInvoice(false);
    }
  };

  const handleCopyInvoice = async () => {
    if (!activeInvoice) return;
    try {
      await navigator.clipboard.writeText(activeInvoice.invoiceAddress);
      setCopiedInvoice(true);
      onToast('Fiber invoice copied to clipboard.');
      setTimeout(() => setCopiedInvoice(false), 2000);
    } catch {
      onToast('Clipboard unavailable. Select the invoice string directly to copy.');
    }
  };

  const handleSettleAndFanout = async () => {
    if (!activeInvoice) return;
    setSettling(true);
    setCheckoutError(null);

    try {
      if (adapter.mode === 'live') {
        const status = await adapter.getInvoiceStatus(activeInvoice.paymentHash);
        if (status !== 'Paid') {
          setCheckoutError(
            `Invoice status is currently "${status}" on your fnn node. Pay the Fiber invoice from a peer wallet first, then click Verify Payment & Split again.`
          );
          setSettling(false);
          return;
        }
      }

      const orderId = `ord_${Date.now().toString(36)}`;
      const certCode = `CS-${activeInvoice.paymentHash.slice(2, 6).toUpperCase()}`;

      const legs = await executeSplitFanout({
        adapter,
        releaseId: release.id,
        orderId,
        allocations: splitPlan.allocations,
      });

      const order: LicenseOrder = {
        id: orderId,
        certificateCode: certCode,
        releaseId: release.id,
        releaseTitle: release.title,
        tierId: activeTier.id,
        tierName: activeTier.name,
        rightsSummary: activeTier.rightsSummary,
        assetSha256: release.assetSha256,
        licenseeName: licenseeName.trim(),
        licenseeProject: licenseeProject.trim() || 'Commercial Release',
        mode: adapter.mode,
        buyerInvoiceAddress: activeInvoice.invoiceAddress,
        buyerPaymentHash: activeInvoice.paymentHash,
        grossShannons: splitPlan.grossShannons.toString(),
        platformFeeShannons: splitPlan.platformFeeShannons.toString(),
        netDistributableShannons: splitPlan.netDistributableShannons.toString(),
        createdAt: new Date().toISOString(),
        legs,
      };

      setCompletedOrder(order);
      onOrderCompleted(order);

      const queuedCount = legs.filter((l) => l.status !== 'settled').length;
      onToast(
        queuedCount > 0
          ? `License #${certCode} issued. ${legs.length - queuedCount} legs settled, ${queuedCount} queued for retry.`
          : `License #${certCode} issued. All ${legs.length} collaborator splits settled.`
      );
    } catch (err) {
      setCheckoutError(err instanceof Error ? err.message : 'Settlement failed.');
    } finally {
      setSettling(false);
    }
  };

  const lastCollab = release.collaborators[release.collaborators.length - 1];
  const lastCollabOffline = lastCollab
    ? simulatedOfflinePubkeys.includes(lastCollab.pubkey.toLowerCase())
    : false;

  return (
    <div>
      <header className="page-header">
        <div>
          <h1>{release.title}</h1>
          <p className="lead" style={{ marginBottom: 0 }}>
            {release.subtitle} · {release.genreOrCategory}
            {release.bpm ? ` · ${release.bpm} BPM` : ''}
          </p>
        </div>
        <div className="mono" style={{ fontSize: '12px', color: 'var(--ink-secondary)' }}>
          Asset SHA-256: {release.assetSha256.slice(0, 16)}…
        </div>
      </header>

      <div className="workbench-split">
        <div>
          <div className="audio-deck" aria-label="Stem audio preview player">
            <button
              type="button"
              className="play-btn"
              onClick={togglePlay}
              aria-label={playing ? 'Stop stem preview' : 'Play stem preview'}
              aria-pressed={playing}
            >
              {playing ? (
                <Square size={16} strokeWidth={1.75} aria-hidden="true" />
              ) : (
                <Play size={18} strokeWidth={1.75} aria-hidden="true" />
              )}
            </button>

            <div className="wave-bars" aria-hidden="true">
              {WAVE_HEIGHTS.map((h, idx) => {
                const played = idx / WAVE_HEIGHTS.length < playProgress;
                return (
                  <div
                    key={idx}
                    className={`wave-bar${played ? ' played' : ''}`}
                    style={{ height: `${h}%` }}
                  />
                );
              })}
            </div>

            <div className="mono" style={{ fontSize: '12px', color: 'var(--ink-secondary)', whiteSpace: 'nowrap' }}>
              {playing ? 'Playing Loop…' : 'Preview Stem'}
            </div>
          </div>

          <section className="workbench-panel" style={{ marginBottom: '24px' }}>
            <h2 className="h3" style={{ marginBottom: '12px' }}>
              Select License Tier
            </h2>
            <div className="tier-list" role="radiogroup" aria-label="License tiers">
              {release.tiers.map((tier) => {
                const selected = tier.id === activeTier.id;
                return (
                  <label
                    key={tier.id}
                    className={`tier-option${selected ? ' selected' : ''}`}
                  >
                    <span style={{ display: 'flex', gap: '10px', alignItems: 'flex-start' }}>
                      <input
                        type="radio"
                        name="licenseTier"
                        checked={selected}
                        onChange={() => {
                          setSelectedTierId(tier.id);
                          setActiveInvoice(null);
                          setCompletedOrder(null);
                        }}
                        style={{ marginTop: '4px' }}
                      />
                      <span>
                        <strong style={{ display: 'block', fontSize: '15px' }}>{tier.name}</strong>
                        <span className="field-helper" style={{ display: 'block', marginTop: '2px' }}>
                          {tier.rightsSummary}
                        </span>
                        <span className="mono" style={{ display: 'block', fontSize: '12px', marginTop: '4px', color: 'var(--ink-muted)' }}>
                          Delivers: {tier.deliverableFormat}
                        </span>
                      </span>
                    </span>
                    <span className="sheet-amount">{tier.priceCkb} CKB</span>
                  </label>
                );
              })}
            </div>

            <form onSubmit={handleCreateInvoice} noValidate>
              <div className="form-grid-2">
                <div className="field-group">
                  <label htmlFor="licensee-name" className="field-label">
                    Licensee Name or Studio *
                  </label>
                  <input
                    id="licensee-name"
                    type="text"
                    className="input"
                    value={licenseeName}
                    onChange={(e) => {
                      setLicenseeName(e.target.value);
                      if (formError) setFormError(null);
                    }}
                    placeholder="Kemi Adeyemi…"
                    aria-invalid={Boolean(formError)}
                    aria-describedby={formError ? 'licensee-err' : undefined}
                    required
                  />
                  {formError ? (
                    <span id="licensee-err" className="field-error" role="alert">
                      {formError}
                    </span>
                  ) : null}
                </div>

                <div className="field-group">
                  <label htmlFor="licensee-project" className="field-label">
                    Song, Video, or Game Title
                  </label>
                  <input
                    id="licensee-project"
                    type="text"
                    className="input"
                    value={licenseeProject}
                    onChange={(e) => setLicenseeProject(e.target.value)}
                    placeholder="Lagos Nights EP…"
                  />
                </div>
              </div>

              {adapter.mode === 'sandbox' && lastCollab ? (
                <label
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '10px',
                    padding: '10px 12px',
                    marginBottom: '16px',
                    borderRadius: '4px',
                    background: 'var(--bg-wash)',
                    border: '1px solid var(--border-rule)',
                    fontSize: '13px',
                    cursor: 'pointer',
                  }}
                >
                  <input
                    type="checkbox"
                    checked={lastCollabOffline}
                    onChange={() => onToggleOfflinePubkey(lastCollab.pubkey.toLowerCase())}
                  />
                  <span>
                    Sandbox test toggle: simulate <strong>{lastCollab.name}</strong> offline during
                    checkout (demonstrates partial-settlement queue + idempotent retry)
                  </span>
                </label>
              ) : null}

              <button
                type="submit"
                className="btn btn-primary"
                disabled={creatingInvoice}
                aria-busy={creatingInvoice}
              >
                {creatingInvoice
                  ? 'Creating Fiber Invoice…'
                  : `Generate ${activeTier.priceCkb} CKB Fiber Invoice`}
              </button>
            </form>
          </section>

          <section className="workbench-panel">
            <h2 className="h3" style={{ marginBottom: '12px' }}>
              Enforced Split Sheet ({release.collaborators.length} Collaborators)
            </h2>
            <div style={{ marginBottom: '14px' }}>
              <SplitAllocationBar collaborators={release.collaborators} />
            </div>
            <ul className="leg-list">
              {splitPlan.allocations.map((alloc) => (
                <li key={alloc.collaboratorId} className="leg-row">
                  <div>
                    <div style={{ fontWeight: 700 }}>{alloc.name}</div>
                    <div style={{ fontSize: '12px', color: 'var(--ink-muted)' }}>
                      {alloc.role} · {(alloc.bps / 100).toFixed(2)}% ({alloc.bps} BPS)
                    </div>
                  </div>
                  <div className="mono" style={{ fontSize: '13px', textAlign: 'right' }}>
                    {formatShannonsAsCkb(alloc.amountShannons)} CKB
                  </div>
                  <span className="mono" style={{ fontSize: '11px', color: 'var(--ink-muted)' }}>
                    {alloc.pubkey.slice(0, 10)}…
                  </span>
                </li>
              ))}
            </ul>
          </section>
        </div>

        <aside className="artifact-sheet" aria-label="Fiber checkout and live keysend fan-out">
          <div className="sheet-head">
            <h2 className="h3">
              {completedOrder
                ? `Split Settled · #${completedOrder.certificateCode}`
                : activeInvoice
                ? 'Fiber Checkout Invoice'
                : 'Checkout Summary'}
            </h2>
            <span className="sheet-amount">{activeTier.priceCkb} CKB</span>
          </div>

          {checkoutError ? (
            <div className="callout-error" role="alert">
              <div style={{ display: 'flex', gap: '8px', alignItems: 'flex-start' }}>
                <AlertTriangle size={16} strokeWidth={1.75} style={{ flexShrink: 0, marginTop: '2px' }} aria-hidden="true" />
                <span>{checkoutError}</span>
              </div>
            </div>
          ) : null}

          {!activeInvoice && !completedOrder ? (
            <div>
              <p className="field-helper" style={{ marginTop: 0 }}>
                Enter your licensee name on the left to mint a {activeTier.priceCkb} CKB Fiber
                invoice. As soon as payment confirms, CutSheet fans out exact integer-Shannon
                keysend payouts to all {release.collaborators.length} collaborators.
              </p>
              <div
                style={{
                  padding: '14px',
                  background: 'var(--bg-wash)',
                  border: '1px solid var(--border-rule)',
                  borderRadius: '4px',
                  fontSize: '13px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '6px',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span>Gross License Price</span>
                  <span className="mono">{formatShannonsAsCkb(splitPlan.grossShannons)} CKB</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span>Platform Routing Fee (1.50%)</span>
                  <span className="mono">{formatShannonsAsCkb(splitPlan.platformFeeShannons)} CKB</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700 }}>
                  <span>Direct Collaborator Payouts</span>
                  <span className="mono">
                    {formatShannonsAsCkb(splitPlan.netDistributableShannons)} CKB
                  </span>
                </div>
              </div>
            </div>
          ) : null}

          {activeInvoice && !completedOrder ? (
            <div aria-live="polite">
              <div style={{ display: 'flex', gap: '16px', alignItems: 'center', marginBottom: '16px', flexWrap: 'wrap' }}>
                {invoiceMatrix ? (
                  <svg
                    width="126"
                    height="126"
                    viewBox="0 0 21 21"
                    role="img"
                    aria-label="Fiber invoice visual fingerprint"
                    style={{
                      background: '#FFFFFF',
                      border: '1px solid var(--border-rule)',
                      borderRadius: '4px',
                      padding: '6px',
                      flexShrink: 0,
                    }}
                  >
                    {invoiceMatrix.map((row, rIdx) =>
                      row.map((cell, cIdx) =>
                        cell ? (
                          <rect
                            key={`${rIdx}-${cIdx}`}
                            x={cIdx}
                            y={rIdx}
                            width="1"
                            height="1"
                            fill="#0F241D"
                          />
                        ) : null
                      )
                    )}
                  </svg>
                ) : null}
                <div style={{ minWidth: 0, flex: '1 1 180px' }}>
                  <div className="tel-label">
                    {adapter.mode === 'live' ? 'Live fnn Testnet Invoice' : 'Sandbox Testnet Invoice'}
                  </div>
                  <div className="hash-text" style={{ marginBottom: '10px' }}>
                    {activeInvoice.invoiceAddress}
                  </div>
                  <button type="button" className="btn btn-ghost btn-sm" onClick={handleCopyInvoice}>
                    {copiedInvoice ? (
                      <Check size={14} strokeWidth={1.75} aria-hidden="true" />
                    ) : (
                      <Copy size={14} strokeWidth={1.75} aria-hidden="true" />
                    )}
                    <span>{copiedInvoice ? 'Copied Invoice' : 'Copy Invoice'}</span>
                  </button>
                </div>
              </div>

              <button
                type="button"
                className="btn btn-primary"
                style={{ width: '100%' }}
                onClick={handleSettleAndFanout}
                disabled={settling}
                aria-busy={settling}
              >
                {settling
                  ? 'Settling & Dispatching Keysend Splits…'
                  : adapter.mode === 'live'
                  ? 'Verify Paid on fnn & Dispatch Splits'
                  : 'Pay Sandbox Invoice & Dispatch Splits'}
              </button>
            </div>
          ) : null}

          {completedOrder ? (
            <div aria-live="polite">
              <div style={{ marginBottom: '16px' }}>
                <SplitAllocationBar
                  collaborators={completedOrder.legs.map((l) => ({
                    id: l.id,
                    name: l.name,
                    role: l.role,
                    bps: l.bps,
                  }))}
                  cascading
                />
              </div>

              <ul className="leg-list" style={{ marginBottom: '16px' }}>
                {completedOrder.legs.map((leg) => (
                  <li key={leg.id} className="leg-row">
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontWeight: 700 }}>{leg.name}</div>
                      <div className="hash-text" style={{ fontSize: '11px' }}>
                        {leg.paymentHash ? `Hash ${leg.paymentHash.slice(0, 14)}…` : leg.lastError}
                      </div>
                    </div>
                    <div className="mono" style={{ fontSize: '13px', textAlign: 'right' }}>
                      {formatShannonsAsCkb(BigInt(leg.amountShannons))} CKB
                    </div>
                    {leg.status === 'settled' ? (
                      <span className="status-badge status-settled">
                        <CheckCircle2 size={13} strokeWidth={1.75} aria-hidden="true" />
                        <span>Settled</span>
                      </span>
                    ) : (
                      <span className="status-badge status-queued">
                        <Clock size={13} strokeWidth={1.75} aria-hidden="true" />
                        <span>Queued</span>
                      </span>
                    )}
                  </li>
                ))}
              </ul>

              <div className="btn-row">
                <a
                  href={`/licenses/${completedOrder.certificateCode}`}
                  className="btn btn-primary"
                  style={{ flex: '1 1 auto' }}
                  onClick={handleLink(`/licenses/${completedOrder.certificateCode}`)}
                >
                  <span>Open License Certificate</span>
                  <ExternalLink size={15} strokeWidth={1.75} aria-hidden="true" />
                </a>
                {completedOrder.legs.some((l) => l.status !== 'settled') ? (
                  <a
                    href="/ledger?status=queued_offline"
                    className="btn btn-secondary"
                    onClick={handleLink('/ledger?status=queued_offline')}
                  >
                    Retry Queued Leg
                  </a>
                ) : null}
              </div>
            </div>
          ) : null}
        </aside>
      </div>
    </div>
  );
}
