import type { MouseEvent } from 'react';
import { CheckCircle2, Clock, Plus } from 'lucide-react';
import { SplitAllocationBar } from '../components/SplitAllocationBar';
import { formatShannonsAsCkb } from '../lib/splitEngine';
import type { FiberMode } from '../lib/fiberRpc';
import type { LicenseOrder, StudioRelease } from '../lib/store';

interface CatalogPageProps {
  releases: StudioRelease[];
  orders: LicenseOrder[];
  mode: FiberMode;
  onNavigate: (path: string) => void;
  onResetSampleData: () => void;
}

export function CatalogPage({
  releases,
  orders,
  mode,
  onNavigate,
  onResetSampleData,
}: CatalogPageProps) {
  const handleLink = (path: string) => (e: MouseEvent<HTMLAnchorElement>) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
    e.preventDefault();
    onNavigate(path);
  };

  const featuredOrder = orders[0] ?? null;

  return (
    <div>
      <section className="diptych">
        <div className="enter-block">
          <h1>Split every license sale in one second.</h1>
          <p className="lead">
            Attach a 10,000-BPS split sheet to any audio stem or asset pack. One Fiber invoice
            settles every collaborator and issues a verifiable license certificate.
          </p>

          <div className="btn-row">
            <a href="/releases/new" className="btn btn-primary" onClick={handleLink('/releases/new')}>
              <Plus size={16} strokeWidth={1.75} aria-hidden="true" />
              <span>Create Split Release</span>
            </a>
            <a href="/ledger" className="btn btn-secondary" onClick={handleLink('/ledger')}>
              <span>Inspect Payout Ledger</span>
            </a>
          </div>

          <div className="telemetry-strip">
            <div>
              <div className="tel-label">Settlement Rail</div>
              <div className="tel-value">Fiber keysend + TLV</div>
            </div>
            <div>
              <div className="tel-label">Platform Fee</div>
              <div className="tel-value">1.50% (150 BPS)</div>
            </div>
            <div>
              <div className="tel-label">Conservation Check</div>
              <div className="tel-value">0 Shannons drift</div>
            </div>
          </div>
        </div>

        <aside className="artifact-sheet enter-block enter-delay-1" aria-label="Latest split settlement sheet">
          {featuredOrder ? (
            <>
              <div className="sheet-head">
                <h2 className="h3" style={{ fontSize: '17px' }}>
                  {featuredOrder.releaseTitle}
                </h2>
                <span className="sheet-amount">
                  {formatShannonsAsCkb(BigInt(featuredOrder.grossShannons))} CKB
                </span>
              </div>

              <div style={{ marginBottom: '16px' }}>
                <SplitAllocationBar
                  collaborators={featuredOrder.legs.map((l) => ({
                    id: l.id,
                    name: l.name,
                    role: l.role,
                    bps: l.bps,
                  }))}
                />
              </div>

              <ul className="leg-list">
                {featuredOrder.legs.map((leg) => (
                  <li key={leg.id} className="leg-row">
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontWeight: 700 }}>{leg.name}</div>
                      <div style={{ fontSize: '12px', color: 'var(--ink-muted)' }}>
                        {leg.role} · {new Intl.NumberFormat('en-US').format(leg.bps)} BPS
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
                      <a
                        href="/ledger?status=queued_offline"
                        className="status-badge status-queued"
                        style={{ textDecoration: 'none' }}
                        onClick={handleLink('/ledger?status=queued_offline')}
                      >
                        <Clock size={13} strokeWidth={1.75} aria-hidden="true" />
                        <span>Queued · Retry</span>
                      </a>
                    )}
                  </li>
                ))}
              </ul>

              <div
                style={{
                  marginTop: '14px',
                  paddingTop: '12px',
                  borderTop: '1px solid var(--border-rule)',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: '10px',
                  fontSize: '12px',
                  color: 'var(--ink-secondary)',
                }}
              >
                <span className="mono">
                  Fee {formatShannonsAsCkb(BigInt(featuredOrder.platformFeeShannons))} · Net{' '}
                  {formatShannonsAsCkb(BigInt(featuredOrder.netDistributableShannons))} CKB
                </span>
                <a
                  href={`/licenses/${featuredOrder.certificateCode}`}
                  className="mono"
                  style={{ fontWeight: 600, color: 'var(--accent-primary)' }}
                  onClick={handleLink(`/licenses/${featuredOrder.certificateCode}`)}
                >
                  Cert #{featuredOrder.certificateCode}
                </a>
              </div>
            </>
          ) : (
            <div className="empty-state" style={{ border: 'none', padding: '8px 0' }}>
              <h2 className="h3" style={{ marginBottom: '8px' }}>
                No settled orders recorded yet
              </h2>
              <p className="field-helper" style={{ marginTop: 0, marginBottom: '16px' }}>
                Open any release storefront below to test a Fiber license checkout and watch the
                collaborator keysend fan-out.
              </p>
              <a href="/releases/new" className="btn btn-primary btn-sm" onClick={handleLink('/releases/new')}>
                Create Split Release
              </a>
            </div>
          )}
        </aside>
      </section>

      <section className="section-block enter-block enter-delay-2">
        <div className="section-head">
          <h2>Studio Release Ledger</h2>
          <span className="section-note">
            {releases.length} {releases.length === 1 ? 'release' : 'releases'} in studio ·{' '}
            {mode === 'live' ? 'Live local fnn RPC active' : 'Sandbox mode (sample releases labeled)'}
          </span>
        </div>

        {releases.length === 0 ? (
          <div className="empty-state">
            <h3 className="h3" style={{ marginBottom: '8px' }}>
              Your studio release ledger is empty
            </h3>
            <p className="lead" style={{ marginBottom: '18px' }}>
              Publish a new release with a 10,000-BPS split sheet, or restore the three sample studio
              releases to test checkout and offline leg recovery.
            </p>
            <div className="btn-row">
              <a href="/releases/new" className="btn btn-primary" onClick={handleLink('/releases/new')}>
                Create Split Release
              </a>
              <button type="button" className="btn btn-secondary" onClick={onResetSampleData}>
                Restore Sample Releases
              </button>
            </div>
          </div>
        ) : (
          <table className="ledger-table">
            <thead>
              <tr>
                <th>Release</th>
                <th>Split Sheet</th>
                <th className="num">From</th>
                <th className="num">Payout Legs</th>
                <th className="num">Action</th>
              </tr>
            </thead>
            <tbody>
              {releases.map((rel) => {
                const relOrders = orders.filter((o) => o.releaseId === rel.id);
                const allLegs = relOrders.flatMap((o) => o.legs);
                const settledLegs = allLegs.filter((l) => l.status === 'settled').length;
                const queuedLegs = allLegs.filter((l) => l.status === 'queued_offline').length;
                const minTier = rel.tiers.reduce(
                  (min, t) => (Number(t.priceCkb) < min ? Number(t.priceCkb) : min),
                  Number(rel.tiers[0]?.priceCkb ?? 0)
                );
                const pctSummary = rel.collaborators.map((c) => Math.round(c.bps / 100)).join(' / ');

                return (
                  <tr key={rel.id}>
                    <td data-label="Release">
                      <div style={{ fontWeight: 700, fontSize: '16px' }}>
                        {rel.title}{' '}
                        {rel.isSample ? (
                          <span className="status-badge status-neutral" style={{ marginLeft: '6px' }}>
                            Sample
                          </span>
                        ) : null}
                      </div>
                      <div style={{ fontSize: '13px', color: 'var(--ink-secondary)' }}>
                        {rel.subtitle} · SHA-256 <span className="mono">{rel.assetSha256.slice(0, 10)}…</span>
                      </div>
                    </td>
                    <td data-label="Split Sheet">
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                        <div style={{ width: '112px', flexShrink: 0 }}>
                          <SplitAllocationBar collaborators={rel.collaborators} compact />
                        </div>
                        <span style={{ fontSize: '13px', color: 'var(--ink-secondary)' }}>
                          {rel.collaborators.length} collaborators ({pctSummary})
                        </span>
                      </div>
                    </td>
                    <td className="num" data-label="From">
                      {minTier} CKB
                    </td>
                    <td className="num" data-label="Payout Legs">
                      {allLegs.length === 0 ? (
                        <span style={{ color: 'var(--ink-muted)' }}>No sales yet</span>
                      ) : queuedLegs > 0 ? (
                        <span style={{ color: 'var(--status-queued-text)', fontWeight: 600 }}>
                          {settledLegs} / {allLegs.length} ({queuedLegs} queued)
                        </span>
                      ) : (
                        <span>
                          {settledLegs} / {allLegs.length} settled
                        </span>
                      )}
                    </td>
                    <td className="num" data-label="Action">
                      <a
                        href={`/releases/${rel.id}`}
                        className="btn btn-secondary btn-sm mobile-full-btn"
                        onClick={handleLink(`/releases/${rel.id}`)}
                      >
                        Open Storefront
                      </a>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </section>
    </div>
  );
}
