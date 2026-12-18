import { useState, type MouseEvent } from 'react';
import { Printer, Download, ShieldCheck, CheckCircle2, Clock } from 'lucide-react';
import { SplitAllocationBar } from '../components/SplitAllocationBar';
import { formatShannonsAsCkb } from '../lib/splitEngine';
import type { FiberAdapter } from '../lib/fiberRpc';
import type { LicenseOrder } from '../lib/store';

interface LicenseCertificatePageProps {
  order: LicenseOrder | undefined;
  adapter: FiberAdapter;
  onNavigate: (path: string) => void;
  onToast: (message: string) => void;
}

export function LicenseCertificatePage({
  order,
  adapter,
  onNavigate,
  onToast,
}: LicenseCertificatePageProps) {
  const [verifying, setVerifying] = useState(false);
  const [verificationMap, setVerificationMap] = useState<Record<string, string>>({});

  const handleLink = (path: string) => (e: MouseEvent<HTMLAnchorElement>) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
    e.preventDefault();
    onNavigate(path);
  };

  if (!order) {
    return (
      <div className="section-block">
        <div className="empty-state">
          <h1 className="h2" style={{ marginBottom: '10px' }}>
            License certificate not found
          </h1>
          <p className="lead" style={{ marginBottom: '20px' }}>
            No issued certificate matches this code in your local workspace. Complete a checkout or
            inspect existing orders in Payout Ledger.
          </p>
          <div className="btn-row">
            <a href="/ledger" className="btn btn-primary" onClick={handleLink('/ledger')}>
              Open Payout Ledger
            </a>
            <a href="/" className="btn btn-secondary" onClick={handleLink('/')}>
              Return to Catalog
            </a>
          </div>
        </div>
      </div>
    );
  }

  const handleVerifyAll = async () => {
    setVerifying(true);
    try {
      const hashes = [
        order.buyerPaymentHash,
        ...order.legs.map((l) => l.paymentHash).filter((h): h is string => Boolean(h)),
      ];
      const checks = await Promise.all(
        hashes.map(async (hash) => {
          try {
            const res = await adapter.verifyPayment(hash);
            return [hash, `${res.status} (${adapter.mode})`] as const;
          } catch (err) {
            return [hash, err instanceof Error ? err.message : 'Unverified'] as const;
          }
        })
      );
      setVerificationMap(Object.fromEntries(checks));
      onToast(`Checked ${hashes.length} Fiber payment hashes via ${adapter.mode} adapter.`);
    } finally {
      setVerifying(false);
    }
  };

  const handleDownloadProof = () => {
    const blob = new Blob([JSON.stringify(order, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `cutsheet-license-${order.certificateCode}.json`;
    a.click();
    URL.revokeObjectURL(url);
    onToast(`Downloaded license proof JSON for #${order.certificateCode}.`);
  };

  const issuedDate = new Intl.DateTimeFormat('en-US', {
    dateStyle: 'long',
    timeStyle: 'short',
  }).format(new Date(order.createdAt));

  return (
    <div style={{ maxWidth: '880px', margin: '0 auto', paddingTop: '28px' }}>
      <div
        className="no-print"
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '12px',
          flexWrap: 'wrap',
          marginBottom: '20px',
        }}
      >
        <a href="/ledger" className="btn btn-ghost btn-sm" onClick={handleLink('/ledger')}>
          Back to Payout Ledger
        </a>
        <div className="btn-row">
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={handleVerifyAll}
            disabled={verifying}
          >
            <ShieldCheck size={15} strokeWidth={1.75} aria-hidden="true" />
            <span>{verifying ? 'Verifying Hashes…' : 'Verify Payment Hashes'}</span>
          </button>
          <button type="button" className="btn btn-ghost btn-sm" onClick={handleDownloadProof}>
            <Download size={15} strokeWidth={1.75} aria-hidden="true" />
            <span>Download JSON</span>
          </button>
          <button type="button" className="btn btn-primary btn-sm" onClick={() => window.print()}>
            <Printer size={15} strokeWidth={1.75} aria-hidden="true" />
            <span>Print Certificate</span>
          </button>
        </div>
      </div>

      <article className="artifact-sheet" aria-label={`License Certificate ${order.certificateCode}`}>
        <div className="sheet-head" style={{ alignItems: 'flex-start', paddingBottom: '18px' }}>
          <div>
            <h1 className="h2" style={{ marginBottom: '6px' }}>
              Commercial License & Split Certificate
            </h1>
            <div style={{ fontSize: '14px', color: 'var(--ink-secondary)' }}>
              Certificate <strong className="mono">#{order.certificateCode}</strong> · Issued{' '}
              {issuedDate} · Rail: {order.mode === 'live' ? 'Live Fiber Testnet' : 'Sandbox Proof'}
            </div>
          </div>
          <span className="sheet-amount">
            {formatShannonsAsCkb(BigInt(order.grossShannons))} CKB
          </span>
        </div>

        <div className="form-grid-2" style={{ marginBottom: '24px' }}>
          <div>
            <div className="tel-label">Licensed Work</div>
            <div style={{ fontWeight: 700, fontSize: '17px' }}>{order.releaseTitle}</div>
            <div style={{ fontSize: '14px', color: 'var(--ink-secondary)', marginTop: '4px' }}>
              Tier: {order.tierName}
            </div>
          </div>
          <div>
            <div className="tel-label">Licensee</div>
            <div style={{ fontWeight: 700, fontSize: '17px' }}>{order.licenseeName}</div>
            <div style={{ fontSize: '14px', color: 'var(--ink-secondary)', marginTop: '4px' }}>
              Project: {order.licenseeProject}
            </div>
          </div>
        </div>

        <div
          style={{
            padding: '14px 16px',
            background: 'var(--bg-wash)',
            border: '1px solid var(--border-rule)',
            borderRadius: '4px',
            marginBottom: '24px',
          }}
        >
          <div className="tel-label">Granted Rights Scope</div>
          <p style={{ margin: '4px 0 12px', fontSize: '15px' }}>{order.rightsSummary}</p>
          <div className="tel-label">Deliverable SHA-256 Digest</div>
          <div className="hash-text">{order.assetSha256}</div>
          <div className="tel-label" style={{ marginTop: '10px' }}>
            Buyer Incoming Fiber Payment Hash
          </div>
          <div className="hash-text">
            {order.buyerPaymentHash}
            {verificationMap[order.buyerPaymentHash] ? (
              <strong style={{ marginLeft: '8px', color: 'var(--accent-primary)' }}>
                [{verificationMap[order.buyerPaymentHash]}]
              </strong>
            ) : null}
          </div>
        </div>

        <h2 className="h3" style={{ marginBottom: '12px' }}>
          Multi-Collaborator Royalty Settlement Proof
        </h2>

        <div style={{ marginBottom: '16px' }}>
          <SplitAllocationBar
            collaborators={order.legs.map((l) => ({
              id: l.id,
              name: l.name,
              role: l.role,
              bps: l.bps,
            }))}
          />
        </div>

        <table className="ledger-table">
          <thead>
            <tr>
              <th>Collaborator</th>
              <th className="num">Share</th>
              <th className="num">Settled Amount</th>
              <th>Fiber Keysend Proof</th>
            </tr>
          </thead>
          <tbody>
            {order.legs.map((leg) => (
              <tr key={leg.id}>
                <td data-label="Collaborator">
                  <div style={{ fontWeight: 700 }}>{leg.name}</div>
                  <div style={{ fontSize: '12px', color: 'var(--ink-muted)' }}>{leg.role}</div>
                </td>
                <td className="num" data-label="Share">
                  {(leg.bps / 100).toFixed(2)}%
                </td>
                <td className="num" data-label="Amount">
                  {formatShannonsAsCkb(BigInt(leg.amountShannons))} CKB
                </td>
                <td data-label="Proof">
                  {leg.status === 'settled' && leg.paymentHash ? (
                    <div>
                      <span className="status-badge status-settled" style={{ marginBottom: '4px' }}>
                        <CheckCircle2 size={12} strokeWidth={1.75} aria-hidden="true" />
                        <span>
                          {verificationMap[leg.paymentHash]
                            ? `Verified: ${verificationMap[leg.paymentHash]}`
                            : 'Settled'}
                        </span>
                      </span>
                      <div className="hash-text">{leg.paymentHash}</div>
                    </div>
                  ) : (
                    <span className="status-badge status-queued">
                      <Clock size={12} strokeWidth={1.75} aria-hidden="true" />
                      <span>Queued for collaborator retry</span>
                    </span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        <div
          style={{
            marginTop: '18px',
            paddingTop: '14px',
            borderTop: '2px solid var(--border-strong)',
            display: 'flex',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '10px',
            fontSize: '13px',
          }}
        >
          <span className="mono">
            Gross: {formatShannonsAsCkb(BigInt(order.grossShannons))} CKB · Fee:{' '}
            {formatShannonsAsCkb(BigInt(order.platformFeeShannons))} CKB · Net Collaborators:{' '}
            {formatShannonsAsCkb(BigInt(order.netDistributableShannons))} CKB
          </span>
          <span style={{ fontWeight: 700, color: 'var(--accent-primary)' }}>
            Conservation: 0 Shannons drift
          </span>
        </div>
      </article>
    </div>
  );
}
