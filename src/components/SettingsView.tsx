import React, { useState } from 'react';
import { HouseholdData, HouseholdSettings } from '../types';
import { getApiBaseUrl, setCustomApiBaseUrl } from '../services/api';
import { LogOut, RefreshCw, Server, Save, User, CheckCircle2 } from 'lucide-react';

interface SettingsViewProps {
  data: HouseholdData;
  onUpdateSettings: (settings: HouseholdSettings) => void;
  onLogout: () => void;
  onManualSync: () => void;
  lastSyncTime: string | null;
  syncing: boolean;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  data,
  onUpdateSettings,
  onLogout,
  onManualSync,
  lastSyncTime,
  syncing,
}) => {
  const [monthlyBudget, setMonthlyBudget] = useState(
    String(data.settings?.monthlyBudget || 30000)
  );
  const [mohammedBudget, setMohammedBudget] = useState(
    String(data.settings?.mohammedBudget || 10000)
  );
  const [dharshiniBudget, setDharshiniBudget] = useState(
    String(data.settings?.dharshiniBudget || 10000)
  );
  const [apiUrl, setApiUrl] = useState(getApiBaseUrl() || '');
  const [savedNotice, setSavedNotice] = useState(false);

  const handleSaveSettings = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateSettings({
      monthlyBudget: parseFloat(monthlyBudget) || 30000,
      mohammedBudget: parseFloat(mohammedBudget) || 10000,
      dharshiniBudget: parseFloat(dharshiniBudget) || 10000,
    });
    setCustomApiBaseUrl(apiUrl);
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2500);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      <div>
        <h1 style={{ fontSize: '20px', fontWeight: 700, color: 'var(--text-main)', marginBottom: '4px' }}>
          Settings & Preferences
        </h1>
        <p style={{ fontSize: '13px', color: 'var(--text-muted)' }}>
          Configure household budgets, API connection, and session controls.
        </p>
      </div>

      {savedNotice && (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            backgroundColor: 'var(--positive-light)',
            color: 'var(--positive)',
            padding: '12px 16px',
            borderRadius: 'var(--border-radius-md)',
            fontSize: '13px',
            fontWeight: 500,
          }}
        >
          <CheckCircle2 size={18} /> Settings successfully saved and updated!
        </div>
      )}

      {/* Sync Status Card */}
      <div className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <h3 style={{ fontSize: '15px', fontWeight: 600 }}>GitHub Gist Cloud Sync</h3>
            <p style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '2px' }}>
              {lastSyncTime
                ? `Last synchronized: ${new Date(lastSyncTime).toLocaleTimeString()}`
                : 'Synchronized with cloud'}
            </p>
          </div>
          <button
            onClick={onManualSync}
            disabled={syncing}
            className="btn-secondary"
            style={{ padding: '8px 14px', fontSize: '12px' }}
          >
            <RefreshCw
              size={14}
              style={{
                animation: syncing ? 'spin 1s linear infinite' : 'none',
              }}
            />
            {syncing ? 'Syncing...' : 'Sync Now'}
          </button>
        </div>
      </div>

      {/* Budget Configuration Form */}
      <form onSubmit={handleSaveSettings} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
        <div className="card">
          <h2 style={{ fontSize: '15px', fontWeight: 600, marginBottom: '16px' }}>
            Monthly Budget Limits (₹)
          </h2>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <div>
              <label style={{ display: 'block', fontSize: '13px', color: 'var(--text-muted)', marginBottom: '4px' }}>
                Total Household Monthly Budget
              </label>
              <input
                type="number"
                value={monthlyBudget}
                onChange={(e) => setMonthlyBudget(e.target.value)}
                required
              />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '13px', color: 'var(--text-muted)', marginBottom: '4px' }}>
                  Mohammed's Personal Target
                </label>
                <input
                  type="number"
                  value={mohammedBudget}
                  onChange={(e) => setMohammedBudget(e.target.value)}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '13px', color: 'var(--text-muted)', marginBottom: '4px' }}>
                  Dharshini's Personal Target
                </label>
                <input
                  type="number"
                  value={dharshiniBudget}
                  onChange={(e) => setDharshiniBudget(e.target.value)}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Backend Endpoint Config */}
        <div className="card">
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px' }}>
            <Server size={18} color="var(--primary)" />
            <h2 style={{ fontSize: '15px', fontWeight: 600 }}>Cloudflare Worker URL</h2>
          </div>
          <p style={{ fontSize: '12px', color: 'var(--text-muted)', marginBottom: '12px' }}>
            Configure your deployed Cloudflare Worker API address (e.g., https://ours-worker.yoursubdomain.workers.dev).
          </p>
          <input
            type="url"
            placeholder="https://ours-worker.workers.dev (leave blank for default)"
            value={apiUrl}
            onChange={(e) => setApiUrl(e.target.value)}
          />
        </div>

        <button type="submit" className="btn-primary" style={{ padding: '14px', fontSize: '15px' }}>
          <Save size={18} />
          <span>Save Changes</span>
        </button>
      </form>

      {/* Account / Session Info */}
      <div className="card">
        <h2 style={{ fontSize: '15px', fontWeight: 600, marginBottom: '12px' }}>
          Active Shared Account
        </h2>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '16px' }}>
          <div
            style={{
              width: '40px',
              height: '40px',
              borderRadius: '50%',
              backgroundColor: 'var(--primary-light)',
              color: 'var(--primary)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <User size={20} />
          </div>
          <div>
            <div style={{ fontWeight: 600, fontSize: '14px' }}>Salludharsha</div>
            <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
              Mohammed & Dharshini's Household
            </div>
          </div>
        </div>

        <button
          onClick={onLogout}
          className="btn-secondary"
          style={{ width: '100%', color: 'var(--negative)', borderColor: 'var(--negative-light)' }}
        >
          <LogOut size={16} />
          <span>Sign Out of OURS</span>
        </button>
      </div>

      <style>{`
        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
};
