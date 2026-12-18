import { useState, type MouseEvent } from 'react';
import { Menu, X, SlidersHorizontal } from 'lucide-react';
import type { FiberMode } from '../lib/fiberRpc';

interface StudioHeaderProps {
  currentPath: string;
  mode: FiberMode;
  pudgeTip: number | null;
  queuedCount: number;
  onNavigate: (path: string) => void;
  onOpenConnection: () => void;
}

export function StudioHeader({
  currentPath,
  mode,
  pudgeTip,
  queuedCount,
  onNavigate,
  onOpenConnection,
}: StudioHeaderProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLink = (path: string) => (e: MouseEvent<HTMLAnchorElement>) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
    e.preventDefault();
    setMobileOpen(false);
    onNavigate(path);
  };

  const tipLabel = pudgeTip ? `Pudge #${new Intl.NumberFormat('en-US').format(pudgeTip)}` : 'Connect fnn RPC';
  const modeLabel = mode === 'live' ? `Live fnn · ${tipLabel}` : `Sandbox · ${tipLabel}`;

  return (
    <>
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>

      <header className="topbar">
        <a
          href="/"
          className="brand-link"
          onClick={handleLink('/')}
          translate="no"
        >
          <span className="brand-mark" aria-hidden="true">
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="#0F241D" strokeWidth="1.8">
              <line x1="2" y1="4" x2="14" y2="4" />
              <line x1="2" y1="8" x2="10" y2="8" stroke="#0C6B4E" />
              <line x1="2" y1="12" x2="14" y2="12" />
            </svg>
          </span>
          CutSheet
        </a>

        <nav className="desktop-nav" aria-label="Primary">
          <a
            href="/"
            className={`nav-item${currentPath === '/' ? ' active' : ''}`}
            onClick={handleLink('/')}
            aria-current={currentPath === '/' ? 'page' : undefined}
          >
            Catalog
          </a>
          <a
            href="/releases/new"
            className={`nav-item${currentPath === '/releases/new' ? ' active' : ''}`}
            onClick={handleLink('/releases/new')}
            aria-current={currentPath === '/releases/new' ? 'page' : undefined}
          >
            New Release
          </a>
          <a
            href="/ledger"
            className={`nav-item${currentPath === '/ledger' ? ' active' : ''}`}
            onClick={handleLink('/ledger')}
            aria-current={currentPath === '/ledger' ? 'page' : undefined}
          >
            Payout Ledger
            {queuedCount > 0 ? (
              <span className="nav-count" aria-label={`${queuedCount} queued payouts`}>
                {queuedCount}
              </span>
            ) : null}
          </a>
        </nav>

        <button
          type="button"
          className="mode-button mode-button-desktop"
          onClick={onOpenConnection}
          aria-label={`Fiber network settings: ${modeLabel}`}
        >
          <span
            className={`mode-dot${mode === 'sandbox' ? ' sandbox' : ''}`}
            aria-hidden="true"
          />
          <span>{modeLabel}</span>
          <SlidersHorizontal size={14} strokeWidth={1.75} aria-hidden="true" />
        </button>

        <button
          type="button"
          className="mobile-menu-trigger"
          onClick={() => setMobileOpen((open) => !open)}
          aria-expanded={mobileOpen}
          aria-controls="mobile-nav-drawer"
          aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
        >
          {mobileOpen ? (
            <X size={18} strokeWidth={1.75} aria-hidden="true" />
          ) : (
            <Menu size={18} strokeWidth={1.75} aria-hidden="true" />
          )}
          <span>Menu</span>
        </button>
      </header>

      {mobileOpen ? (
        <div
          id="mobile-nav-drawer"
          className="workbench-panel"
          style={{ marginTop: '12px', display: 'flex', flexDirection: 'column', gap: '10px' }}
          role="navigation"
          aria-label="Mobile navigation"
        >
          <a
            href="/"
            className={`btn ${currentPath === '/' ? 'btn-primary' : 'btn-ghost'}`}
            onClick={handleLink('/')}
          >
            Catalog
          </a>
          <a
            href="/releases/new"
            className={`btn ${currentPath === '/releases/new' ? 'btn-primary' : 'btn-ghost'}`}
            onClick={handleLink('/releases/new')}
          >
            New Release
          </a>
          <a
            href="/ledger"
            className={`btn ${currentPath === '/ledger' ? 'btn-primary' : 'btn-ghost'}`}
            onClick={handleLink('/ledger')}
          >
            Payout Ledger ({queuedCount} queued)
          </a>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => {
              setMobileOpen(false);
              onOpenConnection();
            }}
          >
            <SlidersHorizontal size={16} strokeWidth={1.75} aria-hidden="true" />
            <span>{mode === 'live' ? 'Live fnn RPC Settings' : 'Sandbox / fnn RPC Settings'}</span>
          </button>
        </div>
      ) : null}
    </>
  );
}
