import { useEffect, useState } from 'react';
import { X, RefreshCw, CheckCircle2, AlertTriangle } from 'lucide-react';
import { createLiveFiberAdapter, type FiberMode, type NodeInfoSummary } from '../lib/fiberRpc';
import type { StudioRelease } from '../lib/store';

interface FiberConnectionDrawerProps {
  open: boolean;
  mode: FiberMode;
  rpcUrl: string;
  pudgeTip: number | null;
  releases: StudioRelease[];
  simulatedOfflinePubkeys: string[];
  onClose: () => void;
  onSaveConnection: (mode: FiberMode, rpcUrl: string) => void;
  onToggleOfflinePubkey: (pubkey: string) => void;
}

export function FiberConnectionDrawer({
  open,
  mode,
  rpcUrl,
  pudgeTip,
  releases,
  simulatedOfflinePubkeys,
  onClose,
  onSaveConnection,
  onToggleOfflinePubkey,
}: FiberConnectionDrawerProps) {
  const [draftMode, setDraftMode] = useState<FiberMode>(mode);
  const [draftRpc, setDraftRpc] = useState(rpcUrl);
  const [probing, setProbing] = useState(false);
  const [probeResult, setProbeResult] = useState<NodeInfoSummary | null>(null);
  const [probeError, setProbeError] = useState<string | null>(null);

  useEffect(() => {
    setDraftMode(mode);
    setDraftRpc(rpcUrl);
  }, [mode, rpcUrl, open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const uniqueCollaborators = Array.from(
    new Map(
      releases.flatMap((r) => r.collaborators).map((c) => [c.pubkey.toLowerCase(), c])
    ).values()
  );

  const handleProbe = async () => {
    setProbing(true);
    setProbeError(null);
    setProbeResult(null);
    try {
      const adapter = createLiveFiberAdapter(draftRpc);
      const info = await adapter.nodeInfo();
      setProbeResult(info);
    } catch (err) {
      setProbeError(
        err instanceof Error
          ? `${err.message}. Start your local fnn node or run "npm run rpc-proxy", or switch back to Sandbox Mode.`
          : 'Could not reach local fnn RPC endpoint. Verify the URL and CORS proxy.'
      );
    } finally {
      setProbing(false);
    }
  };

  return (
    <div
      className="overlay-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="fiber-drawer-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="drawer-panel">
        <div className="sheet-head" style={{ alignItems: 'center' }}>
          <h2 id="fiber-drawer-title" className="h3">
            Fiber Network Connection
          </h2>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={onClose}
            aria-label="Close Fiber connection settings"
          >
            <X size={16} strokeWidth={1.75} aria-hidden="true" />
            <span>Close</span>
          </button>
        </div>

        <p style={{ fontSize: '14px', color: 'var(--ink-secondary)', marginTop: 0 }}>
          Because there is no shared public Fiber LSP for this hackathon, hosted visits run in a
          deterministic Sandbox Mode by default. Point CutSheet at a local fnn JSON-RPC node to send
          live Pudge testnet invoices and keysend payouts.
        </p>

        <div className="workbench-panel" style={{ marginBottom: '20px', padding: '14px 16px' }}>
          <div className="tel-label">Live CKB Pudge L1 Testnet RPC</div>
          <div className="tel-value">
            {pudgeTip
              ? `Connected · Block #${new Intl.NumberFormat('en-US').format(pudgeTip)}`
              : 'Offline / Browser network blocked (Sandbox still operational)'}
          </div>
        </div>

        <fieldset style={{ border: 'none', padding: 0, margin: '0 0 20px' }}>
          <legend className="field-label" style={{ marginBottom: '10px' }}>
            Settlement Runtime
          </legend>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <label className={`tier-option${draftMode === 'sandbox' ? ' selected' : ''}`}>
              <span style={{ display: 'flex', gap: '10px', alignItems: 'flex-start' }}>
                <input
                  type="radio"
                  name="fiberMode"
                  checked={draftMode === 'sandbox'}
                  onChange={() => setDraftMode('sandbox')}
                  style={{ marginTop: '4px' }}
                />
                <span>
                  <strong>Interactive Sandbox Mode</strong>
                  <span className="field-helper" style={{ display: 'block' }}>
                    Deterministic Fiber invoice and keysend settlement for zero-setup testing on Vercel.
                  </span>
                </span>
              </span>
            </label>

            <label className={`tier-option${draftMode === 'live' ? ' selected' : ''}`}>
              <span style={{ display: 'flex', gap: '10px', alignItems: 'flex-start' }}>
                <input
                  type="radio"
                  name="fiberMode"
                  checked={draftMode === 'live'}
                  onChange={() => setDraftMode('live')}
                  style={{ marginTop: '4px' }}
                />
                <span>
                  <strong>Live Local fnn JSON-RPC</strong>
                  <span className="field-helper" style={{ display: 'block' }}>
                    Calls real node_info, new_invoice, get_invoice, send_payment (keysend + TLV), and get_payment.
                  </span>
                </span>
              </span>
            </label>
          </div>
        </fieldset>

        <div className="field-group">
          <label htmlFor="fnn-rpc-url" className="field-label">
            Local fnn JSON-RPC URL
          </label>
          <input
            id="fnn-rpc-url"
            name="rpcUrl"
            type="url"
            className="input mono"
            spellCheck={false}
            autoComplete="off"
            value={draftRpc}
            onChange={(e) => setDraftRpc(e.target.value)}
            placeholder="http://127.0.0.1:8227…"
          />
          <span className="field-helper">
            Run <code>npm run rpc-proxy</code> locally if your browser blocks direct localhost CORS to port 8227.
          </span>
        </div>

        <div className="btn-row" style={{ marginBottom: '16px' }}>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={handleProbe}
            disabled={probing || !draftRpc.trim()}
          >
            <RefreshCw size={15} strokeWidth={1.75} aria-hidden="true" />
            <span>{probing ? 'Probing node_info…' : 'Test fnn Connection'}</span>
          </button>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={() => {
              onSaveConnection(draftMode, draftRpc.trim() || 'http://127.0.0.1:8227');
              onClose();
            }}
          >
            Save Connection Mode
          </button>
        </div>

        {probeResult ? (
          <div
            className="workbench-panel"
            role="status"
            aria-live="polite"
            style={{ marginBottom: '16px', borderColor: 'var(--accent-primary)' }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 700 }}>
              <CheckCircle2 size={16} strokeWidth={1.75} color="#0C6B4E" aria-hidden="true" />
              <span>Connected to {probeResult.version}</span>
            </div>
            <div className="hash-text" style={{ marginTop: '6px' }}>
              Pubkey: {probeResult.pubkey} · Channels: {probeResult.channelCount}
            </div>
          </div>
        ) : null}

        {probeError ? (
          <div className="callout-error" role="alert">
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: '8px' }}>
              <AlertTriangle size={16} strokeWidth={1.75} style={{ flexShrink: 0, marginTop: '2px' }} aria-hidden="true" />
              <span>{probeError}</span>
            </div>
          </div>
        ) : null}

        {draftMode === 'sandbox' ? (
          <div style={{ marginTop: '24px', paddingTop: '20px', borderTop: '1px solid var(--border-rule)' }}>
            <h3 className="h3" style={{ fontSize: '15px', marginBottom: '8px' }}>
              Sandbox Failure Simulation
            </h3>
            <p className="field-helper" style={{ marginTop: 0, marginBottom: '12px' }}>
              Mark any collaborator node offline to watch CutSheet settle online collaborators immediately,
              queue the offline leg, and recover it idempotently from Payout Ledger.
            </p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {uniqueCollaborators.map((c) => {
                const isOffline = simulatedOfflinePubkeys.includes(c.pubkey.toLowerCase());
                return (
                  <label
                    key={c.pubkey}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: '10px',
                      padding: '10px 12px',
                      border: '1px solid var(--border-rule)',
                      borderRadius: '4px',
                      background: 'var(--bg-surface)',
                      cursor: 'pointer',
                    }}
                  >
                    <span>
                      <strong style={{ display: 'block', fontSize: '14px' }}>{c.name}</strong>
                      <span style={{ fontSize: '12px', color: 'var(--ink-muted)' }}>{c.role}</span>
                    </span>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', fontSize: '13px' }}>
                      <input
                        type="checkbox"
                        checked={isOffline}
                        onChange={() => onToggleOfflinePubkey(c.pubkey.toLowerCase())}
                      />
                      <span>{isOffline ? 'Offline' : 'Online'}</span>
                    </span>
                  </label>
                );
              })}
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
