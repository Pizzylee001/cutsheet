import { useMemo, useState, type MouseEvent } from 'react';
import {
  CheckCircle2,
  Clock,
  RefreshCw,
  Download,
  ExternalLink,
  AlertTriangle,
} from 'lucide-react';
import { formatShannonsAsCkb } from '../lib/splitEngine';
import { retryQueuedLeg, type FiberAdapter, type PayoutLeg } from '../lib/fiberRpc';
import { buildLedgerCsv, type LicenseOrder } from '../lib/store';

interface PayoutLedgerPageProps {
  orders: LicenseOrder[];
  adapter: FiberAdapter;
  initialStatusFilter: string;
  onLegUpdated: (orderId: string, updatedLeg: PayoutLeg) => void;
  onNavigate: (path: string) => void;
  onToast: (message: string) => void;
}

export function PayoutLedgerPage({
  orders,
  adapter,
  initialStatusFilter,
  onLegUpdated,
  onNavigate,
  onToast,
}: PayoutLedgerPageProps) {
  const [statusFilter, setStatusFilter] = useState(initialStatusFilter || 'all');
  const [query, setQuery] = useState('');
  const [retryingId, setRetryingId] = useState<string | null>(null);
  const [expandedLegId, setExpandedLegId] = useState<string | null>(null);
  const [retryError, setRetryError] = useState<string | null>(null);

  const flatRows = useMemo(
    () =>
      orders.flatMap((order) =>
        order.legs.map((leg) => ({
          order,
          leg,
        }))
      ),
    [orders]
  );

  const filteredRows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return flatRows.filter(({ order, leg }) => {
      if (statusFilter !== 'all' && leg.status !== statusFilter) return false;
      if (!q) return true;
      return (
        leg.name.toLowerCase().includes(q) ||
        leg.role.toLowerCase().includes(q) ||
        order.releaseTitle.toLowerCase().includes(q) ||
        order.certificateCode.toLowerCase().includes(q) ||
        (leg.paymentHash ?? '').toLowerCase().includes(q)
      );
    });
  }, [flatRows, statusFilter, query]);

  const totals = useMemo(() => {
    let settled = 0n;
    let queued = 0n;
    let queuedCount = 0;
    for (const { leg } of flatRows) {
      const amt = BigInt(leg.amountShannons);
      if (leg.status === 'settled') settled += amt;
      else {
        queued += amt;
        queuedCount += 1;
      }
    }
    return { settled, queued, queuedCount };
  }, [flatRows]);

  const updateUrlFilter = (nextStatus: string) => {
    setStatusFilter(nextStatus);
    const url = nextStatus === 'all' ? '/ledger' : `/ledger?status=${encodeURIComponent(nextStatus)}`;
    window.history.replaceState({}, '', url);
  };

  const handleLink = (path: string) => (e: MouseEvent<HTMLAnchorElement>) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
    e.preventDefault();
    onNavigate(path);
  };

  const handleRetry = async (order: LicenseOrder, leg: PayoutLeg) => {
    setRetryingId(leg.id);
    setRetryError(null);
    try {
      const updated = await retryQueuedLeg({
        adapter,
        leg,
        releaseId: order.releaseId,
        orderId: order.id,
      });
      onLegUpdated(order.id, updated);
      if (updated.status === 'settled') {
        onToast(`Settled ${formatShannonsAsCkb(BigInt(updated.amountShannons))} CKB to ${updated.name}.`);
      } else {
        setRetryError(
          `${updated.name}'s node is still offline (${updated.lastError ?? 'unreachable'}). Bring the node online in Fiber Connection Settings and retry.`
        );
      }
    } catch (err) {
      setRetryError(err instanceof Error ? err.message : 'Retry failed.');
    } finally {
      setRetryingId(null);
    }
  };

  const handleDownloadCsv = () => {
    const csv = buildLedgerCsv(orders);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `cutsheet-payout-ledger-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    onToast('Downloaded CSV payout audit trail.');
  };

  const handleDownloadJson = () => {
    const blob = new Blob([JSON.stringify(orders, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `cutsheet-payout-ledger-${new Date().toISOString().slice(0, 10)}.json`;
    link.click();
    URL.revokeObjectURL(url);
    onToast('Downloaded JSON settlement archive.');
  };

  const dateFmt = useMemo(
    () =>
      new Intl.DateTimeFormat('en-US', {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      }),
    []
  );

  return (
    <div>
      <header className="page-header">
        <div>
          <h1>Collaborator Payout Ledger</h1>
          <p className="lead" style={{ marginBottom: 0 }}>
            Every license order splits into independent collaborator keysend legs. Offline peers
            queue safely and retry idempotently without ever double-paying settled legs.
          </p>
        </div>

        <div className="btn-row">
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={handleDownloadCsv}
            disabled={orders.length === 0}
          >
            <Download size={15} strokeWidth={1.75} aria-hidden="true" />
            <span>Export CSV</span>
          </button>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={handleDownloadJson}
            disabled={orders.length === 0}
          >
            <Download size={15} strokeWidth={1.75} aria-hidden="true" />
            <span>Export JSON</span>
          </button>
        </div>
      </header>

      <div className="telemetry-strip" style={{ marginTop: '20px', paddingTop: 0, borderTop: 'none' }}>
        <div>
          <div className="tel-label">Settled Collaborator Volume</div>
          <div className="tel-value">{formatShannonsAsCkb(totals.settled)} CKB</div>
        </div>
        <div>
          <div className="tel-label">Queued for Retry</div>
          <div
            className="tel-value"
            style={{ color: totals.queuedCount > 0 ? 'var(--status-queued-text)' : 'var(--ink-primary)' }}
          >
            {formatShannonsAsCkb(totals.queued)} CKB ({totals.queuedCount}{' '}
            {totals.queuedCount === 1 ? 'leg' : 'legs'})
          </div>
        </div>
        <div>
          <div className="tel-label">Total Payout Legs Tracked</div>
          <div className="tel-value">{flatRows.length} legs across {orders.length} orders</div>
        </div>
      </div>

      <div className="filter-bar" role="search" aria-label="Filter payout legs">
        <div className="filter-item">
          <label htmlFor="ledger-status" className="field-label" style={{ display: 'block', marginBottom: '6px' }}>
            Payout Status
          </label>
          <select
            id="ledger-status"
            className="select"
            value={statusFilter}
            onChange={(e) => updateUrlFilter(e.target.value)}
          >
            <option value="all">All Legs ({flatRows.length})</option>
            <option value="queued_offline">Queued Offline ({totals.queuedCount})</option>
            <option value="settled">Settled ({flatRows.length - totals.queuedCount})</option>
          </select>
        </div>

        <div className="filter-item" style={{ flex: '2 1 260px' }}>
          <label htmlFor="ledger-search" className="field-label" style={{ display: 'block', marginBottom: '6px' }}>
            Search Collaborator, Release, Cert, or Hash
          </label>
          <input
            id="ledger-search"
            type="search"
            className="input"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Kofi, Lagos Midnight, CS-8F2A…"
          />
        </div>
      </div>

      {retryError ? (
        <div className="callout-error" role="alert">
          <div style={{ display: 'flex', gap: '8px', alignItems: 'flex-start' }}>
            <AlertTriangle size={16} strokeWidth={1.75} style={{ flexShrink: 0, marginTop: '2px' }} aria-hidden="true" />
            <span>{retryError}</span>
          </div>
        </div>
      ) : null}

      {filteredRows.length === 0 ? (
        <div className="empty-state">
          <h2 className="h3" style={{ marginBottom: '8px' }}>
            {statusFilter === 'queued_offline'
              ? 'No queued payouts remaining'
              : 'No payout legs match your filter'}
          </h2>
          <p className="field-helper" style={{ marginTop: 0, marginBottom: '16px' }}>
            {statusFilter === 'queued_offline'
              ? 'Every collaborator leg from your completed license orders has settled.'
              : 'Clear the search box or switch the status filter back to All Legs.'}
          </p>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => {
              setQuery('');
              updateUrlFilter('all');
            }}
          >
            Show All Legs
          </button>
        </div>
      ) : (
        <table className="ledger-table">
          <thead>
            <tr>
              <th>Collaborator</th>
              <th>Release & Cert</th>
              <th className="num">Share</th>
              <th className="num">Payout</th>
              <th>Status</th>
              <th className="num">Action</th>
            </tr>
          </thead>
          <tbody>
            {filteredRows.map(({ order, leg }) => {
              const expanded = expandedLegId === leg.id;
              return (
                <tr key={leg.id}>
                  <td data-label="Collaborator">
                    <div style={{ fontWeight: 700 }}>{leg.name}</div>
                    <div style={{ fontSize: '12px', color: 'var(--ink-muted)' }}>
                      {leg.role} · Attempts: {leg.attempts}
                    </div>
                  </td>
                  <td data-label="Release">
                    <div style={{ fontWeight: 600 }}>{order.releaseTitle}</div>
                    <div style={{ fontSize: '12px', color: 'var(--ink-secondary)' }}>
                      <a
                        href={`/licenses/${order.certificateCode}`}
                        className="mono"
                        onClick={handleLink(`/licenses/${order.certificateCode}`)}
                      >
                        #{order.certificateCode}
                      </a>{' '}
                      · {dateFmt.format(new Date(leg.updatedAt))}
                    </div>
                  </td>
                  <td className="num" data-label="Share">
                    {(leg.bps / 100).toFixed(2)}%
                  </td>
                  <td className="num" data-label="Payout">
                    {formatShannonsAsCkb(BigInt(leg.amountShannons))} CKB
                  </td>
                  <td data-label="Status">
                    {leg.status === 'settled' ? (
                      <span className="status-badge status-settled">
                        <CheckCircle2 size={13} strokeWidth={1.75} aria-hidden="true" />
                        <span>Settled</span>
                      </span>
                    ) : (
                      <span className="status-badge status-queued">
                        <Clock size={13} strokeWidth={1.75} aria-hidden="true" />
                        <span>Queued Offline</span>
                      </span>
                    )}
                    {expanded ? (
                      <div
                        className="hash-text"
                        style={{
                          marginTop: '8px',
                          padding: '8px 10px',
                          background: 'var(--bg-wash)',
                          border: '1px solid var(--border-rule)',
                          borderRadius: '4px',
                        }}
                      >
                        <div>Pubkey: {leg.pubkey}</div>
                        <div>Hash: {leg.paymentHash ?? 'Not settled yet'}</div>
                        <div>TLV 0x1..0x4: {Object.keys(leg.customRecords).join(', ')}</div>
                        {leg.lastError ? <div>Last note: {leg.lastError}</div> : null}
                      </div>
                    ) : null}
                  </td>
                  <td className="num" data-label="Action">
                    <div style={{ display: 'inline-flex', gap: '8px', flexWrap: 'wrap', justifyContent: 'flex-end' }}>
                      {leg.status !== 'settled' ? (
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          onClick={() => handleRetry(order, leg)}
                          disabled={retryingId === leg.id}
                        >
                          <RefreshCw size={14} strokeWidth={1.75} aria-hidden="true" />
                          <span>{retryingId === leg.id ? 'Retrying…' : 'Retry Payout'}</span>
                        </button>
                      ) : null}
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        onClick={() => setExpandedLegId(expanded ? null : leg.id)}
                        aria-expanded={expanded}
                      >
                        {expanded ? 'Hide TLV' : 'Inspect TLV'}
                      </button>
                      <a
                        href={`/licenses/${order.certificateCode}`}
                        className="btn btn-ghost btn-sm"
                        onClick={handleLink(`/licenses/${order.certificateCode}`)}
                        aria-label={`Open certificate ${order.certificateCode}`}
                      >
                        <ExternalLink size={14} strokeWidth={1.75} aria-hidden="true" />
                      </a>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}
    </div>
  );
}
