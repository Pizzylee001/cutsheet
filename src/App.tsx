import { Component, useEffect, useMemo, useState, type ReactNode } from 'react';
import { StudioHeader } from './components/StudioHeader';
import { FiberConnectionDrawer } from './components/FiberConnectionDrawer';
import { CatalogPage } from './pages/CatalogPage';
import { NewReleasePage } from './pages/NewReleasePage';
import { ReleaseStorefrontPage } from './pages/ReleaseStorefrontPage';
import { PayoutLedgerPage } from './pages/PayoutLedgerPage';
import { LicenseCertificatePage } from './pages/LicenseCertificatePage';
import {
  createLiveFiberAdapter,
  createSandboxFiberAdapter,
  fetchPudgeTipBlock,
  type FiberMode,
  type PayoutLeg,
} from './lib/fiberRpc';
import {
  createInitialState,
  loadState,
  saveState,
  type CutSheetState,
  type LicenseOrder,
  type StudioRelease,
} from './lib/store';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

class StudioErrorBoundary extends Component<{ children: ReactNode }, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false, message: '' };

  static getDerivedStateFromError(err: unknown): ErrorBoundaryState {
    return {
      hasError: true,
      message: err instanceof Error ? err.message : 'Unexpected studio error.',
    };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="app-shell" style={{ paddingTop: '48px' }}>
          <div className="callout-error" role="alert">
            <h1 className="h2" style={{ marginBottom: '8px' }}>
              CutSheet hit an unexpected error
            </h1>
            <p>{this.state.message}</p>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => window.location.reload()}
            >
              Reload Studio
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

export function App() {
  const [state, setState] = useState<CutSheetState>(() => loadState());
  const [locationUrl, setLocationUrl] = useState<string>(
    () => window.location.pathname + window.location.search
  );
  const [connectionOpen, setConnectionOpen] = useState(false);
  const [pudgeTip, setPudgeTip] = useState<number | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    saveState(state);
  }, [state]);

  useEffect(() => {
    const onPopState = () => {
      setLocationUrl(window.location.pathname + window.location.search);
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  useEffect(() => {
    let active = true;
    fetchPudgeTipBlock().then((tip) => {
      if (active && tip) setPudgeTip(tip.blockNumber);
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 4200);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const navigate = (path: string) => {
    if (path !== locationUrl) {
      window.history.pushState({}, '', path);
      setLocationUrl(path);
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  };

  const adapter = useMemo(() => {
    if (state.mode === 'live') {
      return createLiveFiberAdapter(state.rpcUrl);
    }
    return createSandboxFiberAdapter({
      offlinePubkeys: new Set(state.simulatedOfflinePubkeys.map((p) => p.toLowerCase())),
    });
  }, [state.mode, state.rpcUrl, state.simulatedOfflinePubkeys]);

  const queuedCount = useMemo(
    () =>
      state.orders.reduce(
        (sum, o) => sum + o.legs.filter((l) => l.status !== 'settled').length,
        0
      ),
    [state.orders]
  );

  const parsedUrl = new URL(locationUrl, window.location.origin);
  const pathname = parsedUrl.pathname.replace(/\/+$/, '') || '/';
  const statusQuery = parsedUrl.searchParams.get('status') ?? 'all';

  const handleSaveConnection = (mode: FiberMode, rpcUrl: string) => {
    setState((prev) => ({ ...prev, mode, rpcUrl }));
    setToast(mode === 'live' ? `Switched to Live fnn RPC (${rpcUrl}).` : 'Switched to Sandbox Mode.');
  };

  const handleToggleOfflinePubkey = (pubkey: string) => {
    const norm = pubkey.toLowerCase();
    setState((prev) => {
      const exists = prev.simulatedOfflinePubkeys.includes(norm);
      return {
        ...prev,
        simulatedOfflinePubkeys: exists
          ? prev.simulatedOfflinePubkeys.filter((p) => p !== norm)
          : [...prev.simulatedOfflinePubkeys, norm],
      };
    });
  };

  const handleCreateRelease = (release: StudioRelease) => {
    setState((prev) => ({
      ...prev,
      releases: [release, ...prev.releases],
    }));
    setToast(`Published "${release.title}" with 10,000-BPS split sheet.`);
  };

  const handleOrderCompleted = (order: LicenseOrder) => {
    setState((prev) => ({
      ...prev,
      orders: [order, ...prev.orders],
    }));
  };

  const handleLegUpdated = (orderId: string, updatedLeg: PayoutLeg) => {
    setState((prev) => ({
      ...prev,
      orders: prev.orders.map((order) =>
        order.id !== orderId
          ? order
          : {
              ...order,
              legs: order.legs.map((leg) => (leg.id === updatedLeg.id ? updatedLeg : leg)),
            }
      ),
    }));
  };

  const handleResetSampleData = () => {
    setState(createInitialState());
    setToast('Restored sample studio releases and orders.');
  };

  const renderRoute = () => {
    if (pathname === '/') {
      return (
        <CatalogPage
          releases={state.releases}
          orders={state.orders}
          mode={state.mode}
          onNavigate={navigate}
          onResetSampleData={handleResetSampleData}
        />
      );
    }

    if (pathname === '/releases/new') {
      return (
        <NewReleasePage
          adapter={adapter}
          onCreateRelease={handleCreateRelease}
          onNavigate={navigate}
        />
      );
    }

    if (pathname.startsWith('/releases/')) {
      const id = decodeURIComponent(pathname.slice('/releases/'.length));
      const release = state.releases.find((r) => r.id === id);
      return (
        <ReleaseStorefrontPage
          release={release}
          adapter={adapter}
          simulatedOfflinePubkeys={state.simulatedOfflinePubkeys}
          onToggleOfflinePubkey={handleToggleOfflinePubkey}
          onOrderCompleted={handleOrderCompleted}
          onNavigate={navigate}
          onToast={setToast}
        />
      );
    }

    if (pathname === '/ledger') {
      return (
        <PayoutLedgerPage
          orders={state.orders}
          adapter={adapter}
          initialStatusFilter={statusQuery}
          onLegUpdated={handleLegUpdated}
          onNavigate={navigate}
          onToast={setToast}
        />
      );
    }

    if (pathname.startsWith('/licenses/')) {
      const code = decodeURIComponent(pathname.slice('/licenses/'.length)).toUpperCase();
      const order = state.orders.find((o) => o.certificateCode.toUpperCase() === code);
      return (
        <LicenseCertificatePage
          order={order}
          adapter={adapter}
          onNavigate={navigate}
          onToast={setToast}
        />
      );
    }

    return (
      <div className="section-block">
        <div className="empty-state">
          <h1 className="h2" style={{ marginBottom: '10px' }}>
            Page not found
          </h1>
          <p className="lead" style={{ marginBottom: '18px' }}>
            The route <code className="mono">{pathname}</code> does not exist in CutSheet.
          </p>
          <a
            href="/"
            className="btn btn-primary"
            onClick={(e) => {
              e.preventDefault();
              navigate('/');
            }}
          >
            Open Studio Catalog
          </a>
        </div>
      </div>
    );
  };

  return (
    <StudioErrorBoundary>
      <div className="app-shell">
        <StudioHeader
          currentPath={pathname}
          mode={state.mode}
          pudgeTip={pudgeTip}
          queuedCount={queuedCount}
          onNavigate={navigate}
          onOpenConnection={() => setConnectionOpen(true)}
        />

        <main id="main-content" className="main-content">
          {renderRoute()}
        </main>

        <footer className="site-footer">
          <div>
            <strong>CutSheet</strong> · Multi-collaborator licensing and keysend royalty splits on
            Nervos Fiber Network
          </div>
          <div style={{ display: 'flex', gap: '16px', alignItems: 'center' }}>
            <span className="mono">
              {state.mode === 'live' ? `Live fnn: ${state.rpcUrl}` : 'Mode: Sandbox (Local fnn ready)'}
            </span>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={handleResetSampleData}
            >
              Reset Sample Data
            </button>
          </div>
        </footer>

        <FiberConnectionDrawer
          open={connectionOpen}
          mode={state.mode}
          rpcUrl={state.rpcUrl}
          pudgeTip={pudgeTip}
          releases={state.releases}
          simulatedOfflinePubkeys={state.simulatedOfflinePubkeys}
          onClose={() => setConnectionOpen(false)}
          onSaveConnection={handleSaveConnection}
          onToggleOfflinePubkey={handleToggleOfflinePubkey}
        />

        <div className="toast-region" aria-live="polite" aria-atomic="true">
          {toast ? <div className="toast-card">{toast}</div> : null}
        </div>
      </div>
    </StudioErrorBoundary>
  );
}
export default App;
