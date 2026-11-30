import React, { useState } from 'react';
import { Eye, EyeOff, Heart, Lock, User, AlertCircle, Loader2, KeyRound } from 'lucide-react';
import { loginUser } from '../services/api';
import { saveDirectGistConfig, getDirectGistConfig, isDirectMode } from '../services/directGist';

interface LoginScreenProps {
  onLoginSuccess: () => void;
}

export const LoginScreen: React.FC<LoginScreenProps> = ({ onLoginSuccess }) => {
  const [username, setUsername] = useState('Salludharsha');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Direct Gist Setup Drawer State
  const [showSetup, setShowSetup] = useState(!isDirectMode());
  const existingConfig = getDirectGistConfig();
  const [gistToken, setGistToken] = useState(existingConfig.token || '');
  const [gistId, setGistId] = useState(existingConfig.gistId || '24506f79902ffdd5cafa006fecd9a2f7');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!username.trim() || !password) {
      setError('Please enter both username and password.');
      return;
    }

    // If Gist token provided, persist direct mode
    if (gistToken && gistId) {
      saveDirectGistConfig(gistToken, gistId);
    }

    setLoading(true);
    const result = await loginUser(username.trim(), password);
    setLoading(false);

    if (result.success) {
      onLoginSuccess();
    } else {
      setError(result.error || 'Invalid credentials. Please try again.');
    }
  };

  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '24px',
        backgroundColor: 'var(--bg-main)',
      }}
    >
      {/* Brand Header */}
      <div style={{ textAlign: 'center', marginBottom: '28px' }}>
        <div
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            width: '64px',
            height: '64px',
            borderRadius: '50%',
            backgroundColor: 'var(--primary-light)',
            color: 'var(--primary)',
            marginBottom: '16px',
            boxShadow: '0 4px 12px rgba(132, 151, 123, 0.2)',
          }}
        >
          <Heart size={32} fill="var(--primary)" />
        </div>
        <h1
          style={{
            fontSize: '32px',
            fontWeight: 700,
            letterSpacing: '2px',
            color: 'var(--text-main)',
            marginBottom: '6px',
          }}
        >
          OURS
        </h1>
        <p
          style={{
            fontSize: '14px',
            color: 'var(--text-muted)',
            fontStyle: 'italic',
          }}
        >
          “Every little expense, one shared journey.”
        </p>
      </div>

      {/* Login Card */}
      <div
        className="card"
        style={{
          width: '100%',
          maxWidth: '420px',
          padding: '32px 28px',
          boxShadow: '0 8px 30px rgba(41, 43, 40, 0.06)',
          borderRadius: '24px',
        }}
      >
        <h2
          style={{
            fontSize: '18px',
            fontWeight: 600,
            marginBottom: '20px',
            textAlign: 'center',
            color: 'var(--text-main)',
          }}
        >
          Welcome Home
        </h2>

        {error && (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              backgroundColor: 'var(--negative-light)',
              color: 'var(--negative)',
              padding: '12px 14px',
              borderRadius: 'var(--border-radius-md)',
              fontSize: '13px',
              marginBottom: '20px',
            }}
          >
            <AlertCircle size={18} style={{ flexShrink: 0 }} />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div>
            <label
              style={{
                display: 'block',
                fontSize: '13px',
                fontWeight: 500,
                color: 'var(--text-muted)',
                marginBottom: '6px',
              }}
            >
              Username
            </label>
            <div style={{ position: 'relative' }}>
              <User
                size={18}
                color="var(--text-muted)"
                style={{
                  position: 'absolute',
                  left: '14px',
                  top: '50%',
                  transform: 'translateY(-50%)',
                }}
              />
              <input
                type="text"
                placeholder="Enter username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                style={{ paddingLeft: '42px' }}
                autoCapitalize="none"
                autoCorrect="off"
                disabled={loading}
              />
            </div>
          </div>

          <div>
            <label
              style={{
                display: 'block',
                fontSize: '13px',
                fontWeight: 500,
                color: 'var(--text-muted)',
                marginBottom: '6px',
              }}
            >
              Password
            </label>
            <div style={{ position: 'relative' }}>
              <Lock
                size={18}
                color="var(--text-muted)"
                style={{
                  position: 'absolute',
                  left: '14px',
                  top: '50%',
                  transform: 'translateY(-50%)',
                }}
              />
              <input
                type={showPassword ? 'text' : 'password'}
                placeholder="Enter password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                style={{ paddingLeft: '42px', paddingRight: '42px' }}
                disabled={loading}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                style={{
                  position: 'absolute',
                  right: '12px',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  padding: '4px',
                  color: 'var(--text-muted)',
                }}
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </div>

          {/* Toggle In-App Gist Connection */}
          <div style={{ paddingTop: '4px' }}>
            <button
              type="button"
              onClick={() => setShowSetup(!showSetup)}
              style={{
                fontSize: '12px',
                color: 'var(--primary)',
                fontWeight: 500,
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
              }}
            >
              <KeyRound size={14} />
              <span>{showSetup ? 'Hide Storage Credentials' : 'Direct Gist Storage Setup'}</span>
            </button>
          </div>

          {showSetup && (
            <div
              style={{
                padding: '12px',
                backgroundColor: 'var(--bg-main)',
                borderRadius: 'var(--border-radius-md)',
                display: 'flex',
                flexDirection: 'column',
                gap: '10px',
                fontSize: '12px',
                border: '1px solid var(--border-color)',
              }}
            >
              <div>
                <label style={{ display: 'block', color: 'var(--text-muted)', marginBottom: '4px' }}>
                  Private Gist ID
                </label>
                <input
                  type="text"
                  value={gistId}
                  onChange={(e) => setGistId(e.target.value)}
                  placeholder="24506f79902ffdd5cafa006fecd9a2f7"
                  style={{ fontSize: '12px', padding: '8px 12px' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', color: 'var(--text-muted)', marginBottom: '4px' }}>
                  GitHub Personal Access Token
                </label>
                <input
                  type="password"
                  value={gistToken}
                  onChange={(e) => setGistToken(e.target.value)}
                  placeholder="ghp_..."
                  style={{ fontSize: '12px', padding: '8px 12px' }}
                />
              </div>
            </div>
          )}

          <button
            type="submit"
            className="btn-primary"
            disabled={loading}
            style={{
              marginTop: '10px',
              padding: '14px',
              fontSize: '15px',
              borderRadius: 'var(--border-radius-md)',
              opacity: loading ? 0.7 : 1,
            }}
          >
            {loading ? (
              <>
                <Loader2 size={18} style={{ animation: 'spin 1s linear infinite' }} />
                <span>Entering...</span>
              </>
            ) : (
              'Enter Our Space'
            )}
          </button>
        </form>

        <p
          style={{
            marginTop: '20px',
            textAlign: 'center',
            fontSize: '12px',
            color: 'var(--text-light)',
          }}
        >
          Synchronizing to dedicated Private GitHub Gist
        </p>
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
