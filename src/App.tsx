import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  Home,
  Clock,
  Plus,
  PieChart,
  Settings as SettingsIcon,
  RefreshCw,
  CloudOff,
} from 'lucide-react';
import { HouseholdData, Transaction, SavingsGoal, HouseholdSettings } from './types';
import {
  fetchHouseholdData,
  saveHouseholdData,
  logoutUser,
} from './services/api';
import { LoginScreen } from './components/LoginScreen';
import { DashboardView } from './components/DashboardView';
import { TransactionHistory } from './components/TransactionHistory';
import { AnalyticsView } from './components/AnalyticsView';
import { SavingsGoalsView } from './components/SavingsGoalsView';
import { SettingsView } from './components/SettingsView';
import { TransactionModal } from './components/TransactionModal';

export const App: React.FC = () => {
  const [isAuthenticated, setIsAuthenticated] = useState<boolean | null>(null);
  const [activeTab, setActiveTab] = useState<'home' | 'history' | 'goals' | 'analytics' | 'settings'>('home');
  const [data, setData] = useState<HouseholdData | null>(null);
  const [revision, setRevision] = useState<string | undefined>(undefined);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [lastSyncTime, setLastSyncTime] = useState<string | null>(null);
  const [conflictNotice, setConflictNotice] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Modal states
  const [isTxModalOpen, setIsTxModalOpen] = useState(false);
  const [editingTransaction, setEditingTransaction] = useState<Transaction | null>(null);

  // Reference for holding current revision to avoid stale closure during sync
  const revisionRef = useRef<string | undefined>(revision);
  revisionRef.current = revision;

  // Load data from Cloudflare Worker
  const loadData = useCallback(async (showLoadingSpinner: boolean = true) => {
    if (showLoadingSpinner) setSyncing(true);
    setErrorMessage(null);

    const res = await fetchHouseholdData();

    if (showLoadingSpinner) setSyncing(false);
    setLoading(false);

    if (res.error === 'UNAUTHORIZED') {
      setIsAuthenticated(false);
      return;
    }

    if (res.error) {
      setErrorMessage(res.error);
      return;
    }

    if (res.data) {
      setData(res.data);
      setRevision(res.revision);
      setIsAuthenticated(true);
      setLastSyncTime(new Date().toISOString());
    }
  }, []);

  // Initial load
  useEffect(() => {
    loadData();
  }, [loadData]);

  // Synchronize when the app window regains focus (e.g. switching between phones)
  useEffect(() => {
    const handleFocus = () => {
      if (isAuthenticated) {
        loadData(false);
      }
    };
    window.addEventListener('focus', handleFocus);
    window.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible' && isAuthenticated) {
        loadData(false);
      }
    });

    return () => {
      window.removeEventListener('focus', handleFocus);
    };
  }, [isAuthenticated, loadData]);

  // Periodic background synchronization every 60 seconds
  useEffect(() => {
    if (!isAuthenticated) return;
    const interval = setInterval(() => {
      loadData(false);
    }, 60000);
    return () => clearInterval(interval);
  }, [isAuthenticated, loadData]);

  // Save data helper with optimistic concurrency control and automatic reconciliation
  const persistData = async (updatedData: HouseholdData): Promise<boolean> => {
    setSyncing(true);
    setErrorMessage(null);
    setConflictNotice(null);

    const res = await saveHouseholdData(updatedData, revisionRef.current);
    setSyncing(false);

    if (res.error === 'UNAUTHORIZED') {
      setIsAuthenticated(false);
      return false;
    }

    if (res.isConflict) {
      // Conflict resolution: Another user wrote to the gist in the meantime!
      setConflictNotice(
        'Concurrent update detected! Data was updated on another device. We merged and refreshed the newest data.'
      );
      if (res.latestData) {
        // Safe reconciliation: Preserve the user's new/updated transactions that may be missing in latest
        const mergedTransactions = [...res.latestData.transactions];
        for (const localTx of updatedData.transactions) {
          const exists = mergedTransactions.some((t) => t.id === localTx.id);
          if (!exists) {
            mergedTransactions.unshift(localTx);
          }
        }
        const reconciled: HouseholdData = {
          ...res.latestData,
          transactions: mergedTransactions,
          updatedAt: new Date().toISOString(),
        };

        // Try persisting reconciled data
        setData(reconciled);
        setRevision(res.latestRevision);
        await saveHouseholdData(reconciled, res.latestRevision);
        setLastSyncTime(new Date().toISOString());
        return true;
      }
      return false;
    }

    if (res.error) {
      setErrorMessage(res.error);
      return false;
    }

    setData(updatedData);
    if (res.revision) {
      setRevision(res.revision);
    }
    setLastSyncTime(new Date().toISOString());
    return true;
  };

  // Transaction operations
  const handleSaveTransaction = async (tx: Transaction) => {
    if (!data) return;

    const existingIndex = data.transactions.findIndex((t) => t.id === tx.id);
    let updatedList: Transaction[];

    if (existingIndex >= 0) {
      updatedList = [...data.transactions];
      updatedList[existingIndex] = tx;
    } else {
      updatedList = [tx, ...data.transactions];
    }

    const updatedData: HouseholdData = {
      ...data,
      transactions: updatedList,
    };

    await persistData(updatedData);
    setEditingTransaction(null);
  };

  const handleDeleteTransaction = async (id: string) => {
    if (!data) return;

    const updatedData: HouseholdData = {
      ...data,
      transactions: data.transactions.filter((t) => t.id !== id),
    };

    await persistData(updatedData);
  };

  const handleUpdateGoals = async (goals: SavingsGoal[]) => {
    if (!data) return;
    const updatedData: HouseholdData = {
      ...data,
      savingsGoals: goals,
    };
    await persistData(updatedData);
  };

  const handleUpdateSettings = async (settings: HouseholdSettings) => {
    if (!data) return;
    const updatedData: HouseholdData = {
      ...data,
      settings,
    };
    await persistData(updatedData);
  };

  const handleLogout = async () => {
    await logoutUser();
    setIsAuthenticated(false);
    setData(null);
    setRevision(undefined);
  };

  // If initial auth check is ongoing
  if (loading && isAuthenticated === null) {
    return (
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          minHeight: '100vh',
          backgroundColor: 'var(--bg-main)',
          gap: '12px',
        }}
      >
        <div className="sync-dot syncing" style={{ width: '14px', height: '14px' }} />
        <span style={{ fontSize: '14px', color: 'var(--text-muted)' }}>Loading OURS space...</span>
      </div>
    );
  }

  // Not authenticated -> show login screen
  if (!isAuthenticated) {
    return (
      <LoginScreen
        onLoginSuccess={() => {
          setIsAuthenticated(true);
          loadData();
        }}
      />
    );
  }

  // Fallback if data is null but authenticated
  if (!data) {
    return (
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          minHeight: '100vh',
          backgroundColor: 'var(--bg-main)',
          padding: '24px',
          textAlign: 'center',
        }}
      >
        <CloudOff size={36} color="var(--negative)" style={{ marginBottom: '16px' }} />
        <h2 style={{ fontSize: '18px', fontWeight: 600, marginBottom: '8px' }}>
          Unable to connect to data store
        </h2>
        <p style={{ fontSize: '13px', color: 'var(--text-muted)', marginBottom: '20px' }}>
          {errorMessage || 'Make sure your Cloudflare Worker and GitHub Gist credentials are setup.'}
        </p>
        <button onClick={() => loadData()} className="btn-primary">
          <RefreshCw size={16} /> Try Again
        </button>
      </div>
    );
  }

  return (
    <div className="app-container">
      {/* Top Bar with Live Sync Status */}
      <header
        style={{
          padding: '16px 20px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          borderBottom: '1px solid var(--border-color)',
          backgroundColor: 'var(--bg-card)',
          position: 'sticky',
          top: 0,
          zIndex: 50,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span style={{ fontSize: '18px', fontWeight: 800, letterSpacing: '1px', color: 'var(--text-main)' }}>
            OURS
          </span>
          <span
            className="badge badge-secondary"
            style={{ fontSize: '10px', padding: '2px 8px', letterSpacing: '0.5px' }}
          >
            M & D
          </span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <button
            onClick={() => loadData(true)}
            className="sync-badge"
            disabled={syncing}
            title="Click to sync"
          >
            <div
              className={`sync-dot ${
                syncing ? 'syncing' : errorMessage ? 'error' : ''
              }`}
            />
            <span>{syncing ? 'Syncing...' : 'Live'}</span>
          </button>
        </div>
      </header>

      {/* Conflict or Error Notification */}
      {conflictNotice && (
        <div
          style={{
            padding: '12px 20px',
            backgroundColor: 'var(--secondary-light)',
            color: 'var(--text-main)',
            fontSize: '12px',
            borderBottom: '1px solid var(--border-color)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <span>{conflictNotice}</span>
          <button
            onClick={() => setConflictNotice(null)}
            style={{ fontWeight: 600, color: 'var(--primary)', marginLeft: '10px' }}
          >
            Dismiss
          </button>
        </div>
      )}

      {errorMessage && (
        <div
          style={{
            padding: '12px 20px',
            backgroundColor: 'var(--negative-light)',
            color: 'var(--negative)',
            fontSize: '12px',
            borderBottom: '1px solid var(--border-color)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <span>{errorMessage}</span>
          <button
            onClick={() => setErrorMessage(null)}
            style={{ fontWeight: 600, color: 'var(--negative)', marginLeft: '10px' }}
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Main Content View Switcher */}
      <main className="main-content">
        {activeTab === 'home' && (
          <DashboardView
            data={data}
            onNavigateTab={setActiveTab}
            onEditTransaction={(tx) => {
              setEditingTransaction(tx);
              setIsTxModalOpen(true);
            }}
          />
        )}

        {activeTab === 'history' && (
          <TransactionHistory
            data={data}
            onEditTransaction={(tx) => {
              setEditingTransaction(tx);
              setIsTxModalOpen(true);
            }}
            onDeleteTransaction={handleDeleteTransaction}
          />
        )}

        {activeTab === 'goals' && (
          <SavingsGoalsView data={data} onUpdateGoals={handleUpdateGoals} />
        )}

        {activeTab === 'analytics' && <AnalyticsView data={data} />}

        {activeTab === 'settings' && (
          <SettingsView
            data={data}
            onUpdateSettings={handleUpdateSettings}
            onLogout={handleLogout}
            onManualSync={() => loadData(true)}
            lastSyncTime={lastSyncTime}
            syncing={syncing}
          />
        )}
      </main>

      {/* Bottom Navigation Bar */}
      <nav className="bottom-nav">
        <button
          onClick={() => setActiveTab('home')}
          className={`nav-item ${activeTab === 'home' ? 'active' : ''}`}
        >
          <Home size={20} />
          <span>Home</span>
        </button>

        <button
          onClick={() => setActiveTab('history')}
          className={`nav-item ${activeTab === 'history' ? 'active' : ''}`}
        >
          <Clock size={20} />
          <span>History</span>
        </button>

        {/* Center Add Button */}
        <button
          onClick={() => {
            setEditingTransaction(null);
            setIsTxModalOpen(true);
          }}
          className="nav-add-btn"
          aria-label="Add Transaction"
        >
          <Plus size={24} />
        </button>

        <button
          onClick={() => setActiveTab('analytics')}
          className={`nav-item ${activeTab === 'analytics' ? 'active' : ''}`}
        >
          <PieChart size={20} />
          <span>Analytics</span>
        </button>

        <button
          onClick={() => setActiveTab('settings')}
          className={`nav-item ${activeTab === 'settings' ? 'active' : ''}`}
        >
          <SettingsIcon size={20} />
          <span>Settings</span>
        </button>
      </nav>

      {/* Transaction Modal (Add / Edit) */}
      <TransactionModal
        isOpen={isTxModalOpen}
        onClose={() => {
          setIsTxModalOpen(false);
          setEditingTransaction(null);
        }}
        onSave={handleSaveTransaction}
        initialTransaction={editingTransaction}
      />
    </div>
  );
};
