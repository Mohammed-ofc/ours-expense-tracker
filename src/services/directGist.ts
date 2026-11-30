import { HouseholdData } from '../types';

const STORAGE_KEYS = {
  GIST_TOKEN: 'ours_gist_token',
  GIST_ID: 'ours_gist_id',
  PASSWORD_HASH: 'ours_auth_hash',
  SESSION_ACTIVE: 'ours_session_active',
  MODE: 'ours_storage_mode', // 'direct' or 'worker'
};

const DEFAULT_GIST_ID = '24506f79902ffdd5cafa006fecd9a2f7';
const EXPECTED_USER = 'Salludharsha';
// SHA-256 for default password "152045"
const DEFAULT_PASSWORD_HASH = '6fc625854a096bb113abb5a662391e9ba1a05776cf21893024ef8d2ee23938d1';

export async function sha256Hex(data: string): Promise<string> {
  const enc = new TextEncoder();
  const digest = await crypto.subtle.digest('SHA-256', enc.encode(data));
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export function getDirectGistConfig(): { token: string | null; gistId: string | null } {
  return {
    token: localStorage.getItem(STORAGE_KEYS.GIST_TOKEN),
    gistId: localStorage.getItem(STORAGE_KEYS.GIST_ID) || DEFAULT_GIST_ID,
  };
}

export function saveDirectGistConfig(token: string, gistId: string) {
  localStorage.setItem(STORAGE_KEYS.GIST_TOKEN, token.trim());
  localStorage.setItem(STORAGE_KEYS.GIST_ID, gistId.trim());
  localStorage.setItem(STORAGE_KEYS.MODE, 'direct');
}

export function clearDirectGistConfig() {
  localStorage.removeItem(STORAGE_KEYS.GIST_TOKEN);
  localStorage.removeItem(STORAGE_KEYS.GIST_ID);
  localStorage.removeItem(STORAGE_KEYS.SESSION_ACTIVE);
}

export function isDirectMode(): boolean {
  return Boolean(localStorage.getItem(STORAGE_KEYS.GIST_TOKEN));
}

export function isDirectSessionActive(): boolean {
  return localStorage.getItem(STORAGE_KEYS.SESSION_ACTIVE) === 'true';
}

export function setDirectSession(active: boolean) {
  if (active) {
    localStorage.setItem(STORAGE_KEYS.SESSION_ACTIVE, 'true');
  } else {
    localStorage.removeItem(STORAGE_KEYS.SESSION_ACTIVE);
  }
}

export async function verifyDirectLogin(username: string, password: string): Promise<boolean> {
  if (username.trim() !== EXPECTED_USER) return false;
  const hash = await sha256Hex(password);
  const storedHash = localStorage.getItem(STORAGE_KEYS.PASSWORD_HASH) || DEFAULT_PASSWORD_HASH;
  return hash === storedHash;
}

export async function fetchDirectGistData(): Promise<{
  data?: HouseholdData;
  revision?: string;
  error?: string;
}> {
  const { token, gistId } = getDirectGistConfig();
  if (!token || !gistId) {
    return { error: 'Direct Gist configuration missing' };
  }

  try {
    const res = await fetch(`https://api.github.com/gists/${gistId}`, {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: 'application/vnd.github.v3+json',
      },
    });

    if (res.status === 401 || res.status === 403) {
      return { error: 'GitHub authorization failed. Verify your Gist token.' };
    }
    if (res.status === 404) {
      return { error: 'Gist not found. Verify your Gist ID.' };
    }
    if (!res.ok) {
      return { error: `GitHub API error: ${res.status}` };
    }

    const gist: any = await res.json();
    const etag = res.headers.get('etag') || gist.history?.[0]?.version || String(Date.now());
    const file = gist.files?.['ours-data.json'];

    if (!file || !file.content) {
      return { error: 'ours-data.json not found in Gist' };
    }

    const data: HouseholdData = JSON.parse(file.content);
    return { data, revision: etag };
  } catch (err: any) {
    return { error: err.message || 'Failed to fetch Gist data' };
  }
}

export async function saveDirectGistData(
  data: HouseholdData,
  revision?: string
): Promise<{
  success?: boolean;
  revision?: string;
  isConflict?: boolean;
  latestData?: HouseholdData;
  latestRevision?: string;
  error?: string;
}> {
  const { token, gistId } = getDirectGistConfig();
  if (!token || !gistId) {
    return { error: 'Direct Gist configuration missing' };
  }

  try {
    // Optimistic concurrency check: verify current revision
    if (revision) {
      const current = await fetchDirectGistData();
      if (current.data && current.revision && current.revision !== revision) {
        return {
          isConflict: true,
          latestData: current.data,
          latestRevision: current.revision,
          error: 'Conflict: Gist was updated on another device.',
        };
      }
    }

    data.updatedAt = new Date().toISOString();
    const content = JSON.stringify(data, null, 2);

    const res = await fetch(`https://api.github.com/gists/${gistId}`, {
      method: 'PATCH',
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: 'application/vnd.github.v3+json',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        description: 'OURS — Couple Expense Tracker Data Store',
        files: {
          'ours-data.json': { content },
        },
      }),
    });

    if (!res.ok) {
      return { error: `GitHub save failed with status ${res.status}` };
    }

    const result: any = await res.json();
    const newRevision = res.headers.get('etag') || result.history?.[0]?.version || String(Date.now());

    return { success: true, revision: newRevision };
  } catch (err: any) {
    return { error: err.message || 'Failed to save to Gist' };
  }
}
