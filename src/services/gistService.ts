import type { HouseholdData } from '../types';

const API = 'https://api.github.com';
const FILE = 'ours-data.json';
const DESCRIPTION = 'OURS — Mohammed & Dharshini Household Expenses';
const TOKEN_KEY = 'ours_github_token';
const GIST_KEY = 'ours_gist_id';

export interface GistSnapshot { data: HouseholdData; revision: string; }
export class GistError extends Error { constructor(message: string, public status?: number) { super(message); this.name = 'GistError'; } }

function token() { const value = sessionStorage.getItem(TOKEN_KEY); if (!value) throw new GistError('Connect your GitHub account to continue.'); return value; }
export function hasGitHubToken() { return Boolean(sessionStorage.getItem(TOKEN_KEY)); }
function gistId() { return sessionStorage.getItem(GIST_KEY) || localStorage.getItem(GIST_KEY); }
function headers(): HeadersInit { return { Accept: 'application/vnd.github+json', Authorization: `Bearer ${token()}`, 'X-GitHub-Api-Version': '2022-11-28', 'Content-Type': 'application/json' }; }
async function request(path: string, init?: RequestInit) {
  let response: Response;
  try { response = await fetch(`${API}${path}`, { ...init, headers: { ...headers(), ...(init?.headers || {}) } }); }
  catch { throw new GistError('Network error connecting to GitHub. Check your connection and retry.'); }
  if (response.status === 401) throw new GistError('GitHub rejected this token. Check that it is valid.', 401);
  if (response.status === 403) {
    if (response.headers.get('x-ratelimit-remaining') === '0') throw new GistError('GitHub API rate limit reached. Try again later.', 403);
    throw new GistError('GitHub denied access. The token needs Gists read and write permission.', 403);
  }
  if (response.status === 404) throw new GistError('The selected Gist was not found or is not accessible.', 404);
  if (!response.ok) { const body = await response.json().catch(() => ({})); throw new GistError(body.message || `GitHub request failed (${response.status}).`, response.status); }
  return response;
}

export async function validateGitHubToken(value: string) {
  sessionStorage.setItem(TOKEN_KEY, value.trim());
  try { const res = await request('/user'); return await res.json() as { login: string; avatar_url: string }; }
  catch (error) { sessionStorage.removeItem(TOKEN_KEY); throw error; }
}
export function connectGitHub(value: string) { return validateGitHubToken(value); }
export async function checkConnection() { const res = await request('/user'); return await res.json() as { login: string; avatar_url: string }; }
export function setGistId(id: string) { sessionStorage.setItem(GIST_KEY, id.trim()); localStorage.setItem(GIST_KEY, id.trim()); }
export function clearGistId() { sessionStorage.removeItem(GIST_KEY); localStorage.removeItem(GIST_KEY); }
export function getGistId() { return gistId(); }
export function disconnectGitHub() { sessionStorage.removeItem(TOKEN_KEY); }

export async function findExistingGist() {
  const saved = gistId();
  if (saved) {
    const res = await request(`/gists/${saved}`);
    const gist = await res.json();
    if (gist.files?.[FILE]) return gist as any;
  }
  const res = await request('/gists?per_page=100');
  const gists = await res.json() as any[];
  const found = gists.find((g) => g.description === DESCRIPTION && g.files?.[FILE]);
  if (found) setGistId(found.id);
  return found || null;
}

export function emptyHousehold(): HouseholdData {
  return { app: 'OURS', version: 1, household: { name: 'Mohammed & Dharshini', members: [{ id: 'user_1', name: 'Mohammed' }, { id: 'user_2', name: 'Dharshini' }], currency: 'INR', timezone: 'Asia/Kolkata' }, transactions: [], budgets: [], savingsGoals: [], savingsContributions: [], settings: { monthlyBudget: 30000 }, updatedAt: new Date().toISOString() };
}
export async function createGist() {
  const body = { description: DESCRIPTION, public: false, files: { [FILE]: { content: JSON.stringify({ encrypted: true, format: 'OURS-AES-GCM-v1', message: 'Initialize OURS with your encryption passphrase to create encrypted data.' }, null, 2) } } };
  const res = await request('/gists', { method: 'POST', body: JSON.stringify(body) });
  const gist = await res.json(); setGistId(gist.id); return gist;
}

const encode = (bytes: Uint8Array) => btoa(String.fromCharCode(...bytes));
const decode = (text: string) => Uint8Array.from(atob(text), (c) => c.charCodeAt(0));
async function cryptoKey(passphrase: string, salt: Uint8Array) {
  const material = await crypto.subtle.importKey('raw', new TextEncoder().encode(passphrase), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'PBKDF2', salt: salt.slice().buffer as ArrayBuffer, iterations: 310000, hash: 'SHA-256' }, material, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}
export async function encryptData(data: HouseholdData, passphrase: string) {
  if (passphrase.length < 10) throw new GistError('Use an encryption passphrase with at least 10 characters.');
  const salt = crypto.getRandomValues(new Uint8Array(16)); const iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await cryptoKey(passphrase, salt);
  const encrypted = await crypto.subtle.encrypt({ name: 'AES-GCM', iv: iv.slice().buffer as ArrayBuffer }, key, new TextEncoder().encode(JSON.stringify(data)));
  return JSON.stringify({ app: 'OURS', format: 'OURS-AES-GCM-v1', salt: encode(salt), iv: encode(iv), ciphertext: encode(new Uint8Array(encrypted)), updatedAt: new Date().toISOString() }, null, 2);
}
export async function decryptData(content: string, passphrase: string): Promise<HouseholdData> {
  let envelope: any; try { envelope = JSON.parse(content); } catch { throw new GistError('The Gist file is not valid JSON.'); }
  if (envelope?.format !== 'OURS-AES-GCM-v1') {
    if (envelope?.transactions && envelope?.household) return { ...envelope, app: 'OURS', household: { ...envelope.household, members: envelope.household.members || envelope.members || [{ id: 'user_1', name: 'Mohammed' }, { id: 'user_2', name: 'Dharshini' }] }, savingsGoals: envelope.savingsGoals || [], investments: envelope.investments || [], savingsContributions: envelope.savingsContributions || [], settings: envelope.settings || { monthlyBudget: 30000 } } as HouseholdData;
    throw new GistError('This Gist does not contain a supported OURS backup.');
  }
  try {
    const key = await cryptoKey(passphrase, decode(envelope.salt));
    const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: decode(envelope.iv).slice().buffer as ArrayBuffer }, key, decode(envelope.ciphertext).slice().buffer as ArrayBuffer);
    const data = JSON.parse(new TextDecoder().decode(plain));
    if (data.app !== 'OURS' || !Array.isArray(data.transactions)) throw new Error('Invalid OURS data');
    return { ...data, investments: data.investments || [], savingsGoals: data.savingsGoals || [], savingsContributions: data.savingsContributions || [] };
  } catch { throw new GistError('Could not decrypt this Gist. Check the encryption passphrase.'); }
}
export async function readGist(passphrase: string): Promise<GistSnapshot> {
  let id = gistId();
  if (!id) { const existing = await findExistingGist(); if (existing) id = existing.id; else return { data: emptyHousehold(), revision: '' }; }
  const res = await request(`/gists/${id}`); const gist = await res.json(); const file = gist.files?.[FILE];
  if (!file || (!file.content && !file.raw_url)) throw new GistError(`${FILE} is missing from the selected Gist.`);
  let content = file.content as string | undefined;
  if (file.truncated || !content) {
    try { const raw = await fetch(file.raw_url, { headers: { Authorization: `Bearer ${token()}` } }); if (!raw.ok) throw new Error(); content = await raw.text(); }
    catch { throw new GistError('GitHub could not return the complete Gist file. Try again later.'); }
  }
  const revision = gist.history?.[0]?.version || gist.updated_at;
  const parsed = JSON.parse(content!) as { format?: string };
  const data = await decryptData(content!, passphrase);
  if (parsed.format !== 'OURS-AES-GCM-v1') return updateGist(data, passphrase, revision);
  return { data, revision };
}
export async function updateGist(data: HouseholdData, passphrase: string, expectedRevision?: string) {
  const id = gistId(); if (!id) throw new GistError('No Gist is connected.');
  const latestRes = await request(`/gists/${id}`); const latest = await latestRes.json();
  const revision = latest.history?.[0]?.version || latest.updated_at;
  if (expectedRevision && revision !== expectedRevision) throw new GistError('This Gist changed on another device. Refresh it before saving.', 409);
  const files = { [FILE]: { content: await encryptData({ ...data, updatedAt: new Date().toISOString() }, passphrase) } };
  const patchRes = await request(`/gists/${id}`, { method: 'PATCH', body: JSON.stringify({ description: DESCRIPTION, files }) });
  const committed = await patchRes.json();
  const committedRevision = committed.history?.[0]?.version || committed.updated_at;
  const saved = await readGist(passphrase);
  if (committedRevision && saved.revision !== committedRevision) throw new GistError('Another device saved while this update was in progress. Your changes were not confirmed; refresh and retry.', 409);
  return saved;
}
export async function deleteGistFile() {
  const id = gistId(); if (!id) throw new GistError('No Gist is connected.');
  await request(`/gists/${id}`, { method: 'PATCH', body: JSON.stringify({ files: { [FILE]: null } }) });
}
export async function backupGist(passphrase: string) { const snapshot = await readGist(passphrase); return JSON.stringify(snapshot.data, null, 2); }
export async function restoreGist(json: string, passphrase: string) {
  let data: HouseholdData;
  try { data = JSON.parse(json); } catch { throw new GistError('Backup file is not valid JSON.'); }
  if (data?.app !== 'OURS' || data.version !== 1 || !Array.isArray(data.transactions) || !Array.isArray(data.budgets) || !Array.isArray(data.savingsGoals)) throw new GistError('Backup does not match the OURS data format.');
  const ids = new Set<string>();
  const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
  for (const tx of data.transactions) { if (!uuid.test(tx.id) || ids.has(tx.id) || !Number.isFinite(tx.amount) || tx.amount <= 0 || !tx.title || !tx.date) throw new GistError('Backup has a duplicate or invalid transaction.'); ids.add(tx.id); }
  const id = gistId(); if (!id) throw new GistError('No Gist is connected.');
  const res = await request(`/gists/${id}`); const gist = await res.json();
  const rev = gist.history?.[0]?.version || gist.updated_at;
  return updateGist(data, passphrase, rev);
}
