import { HouseholdData } from '../types';
import {
  isDirectMode,
  isDirectSessionActive,
  setDirectSession,
  verifyDirectLogin,
  fetchDirectGistData,
  saveDirectGistData,
} from './directGist';

// Detect API base URL:
// 1. From optional localStorage override
// 2. From VITE_API_URL if configured during build
// 3. Fallback to '/api'
export function getApiBaseUrl(): string {
  const customUrl = localStorage.getItem('ours_api_base_url');
  if (customUrl) {
    return customUrl.replace(/\/+$/, '');
  }
  const envUrl = (import.meta as any).env?.VITE_API_URL;
  if (envUrl) {
    return envUrl.replace(/\/+$/, '');
  }
  return '';
}

export function setCustomApiBaseUrl(url: string) {
  if (!url) {
    localStorage.removeItem('ours_api_base_url');
  } else {
    localStorage.setItem('ours_api_base_url', url.trim().replace(/\/+$/, ''));
  }
}

export interface ApiResponse<T> {
  data?: T;
  revision?: string;
  error?: string;
  isConflict?: boolean;
  latestData?: HouseholdData;
  latestRevision?: string;
}

export async function loginUser(username: string, password: string): Promise<{ success: boolean; error?: string }> {
  // If Direct Gist mode is active
  if (isDirectMode()) {
    const valid = await verifyDirectLogin(username, password);
    if (!valid) {
      return { success: false, error: 'Invalid username or password.' };
    }
    setDirectSession(true);
    return { success: true };
  }

  // Otherwise, route through Cloudflare Worker
  const base = getApiBaseUrl();
  try {
    const res = await fetch(`${base}/api/login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      credentials: 'include',
      body: JSON.stringify({ username, password }),
    });

    const data = await res.json();
    if (!res.ok) {
      return { success: false, error: data.error || 'Login failed.' };
    }

    return { success: true };
  } catch (err: any) {
    return { success: false, error: err.message || 'Network error connecting to server.' };
  }
}

export async function logoutUser(): Promise<void> {
  if (isDirectMode()) {
    setDirectSession(false);
    return;
  }

  const base = getApiBaseUrl();
  try {
    await fetch(`${base}/api/logout`, {
      method: 'POST',
      credentials: 'include',
    });
  } catch (err) {
    console.error('Logout error:', err);
  }
}

export async function fetchHouseholdData(): Promise<ApiResponse<HouseholdData>> {
  if (isDirectMode()) {
    if (!isDirectSessionActive()) {
      return { error: 'UNAUTHORIZED' };
    }
    return fetchDirectGistData();
  }

  const base = getApiBaseUrl();
  try {
    const res = await fetch(`${base}/api/data`, {
      method: 'GET',
      credentials: 'include',
    });

    if (res.status === 401) {
      return { error: 'UNAUTHORIZED' };
    }

    const json = await res.json();
    if (!res.ok) {
      return { error: json.error || `Error ${res.status}` };
    }

    return {
      data: json.data,
      revision: json.revision,
    };
  } catch (err: any) {
    return { error: err.message || 'Network error loading data.' };
  }
}

export async function saveHouseholdData(
  data: HouseholdData,
  revision?: string
): Promise<ApiResponse<void>> {
  if (isDirectMode()) {
    if (!isDirectSessionActive()) {
      return { error: 'UNAUTHORIZED' };
    }
    return saveDirectGistData(data, revision);
  }

  const base = getApiBaseUrl();
  try {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };
    if (revision) {
      headers['X-Revision'] = revision;
    }

    const res = await fetch(`${base}/api/data`, {
      method: 'PUT',
      headers,
      credentials: 'include',
      body: JSON.stringify({ data, revision }),
    });

    const json = await res.json();

    if (res.status === 401) {
      return { error: 'UNAUTHORIZED' };
    }

    if (res.status === 409) {
      return {
        error: json.error || 'Conflict detected',
        isConflict: true,
        latestData: json.latestData,
        latestRevision: json.latestRevision,
      };
    }

    if (!res.ok) {
      return { error: json.error || 'Failed to save changes.' };
    }

    return { revision: json.revision };
  } catch (err: any) {
    return { error: err.message || 'Network error saving data.' };
  }
}
