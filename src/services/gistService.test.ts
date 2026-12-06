import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createGist, decryptData, emptyHousehold, encryptData, GistError, readGist, setGistId, updateGist, validateGitHubToken } from './gistService';

describe('encrypted Gist payloads', () => {
  it('round trips the household document with the shared passphrase', async () => {
    const household = emptyHousehold();
    household.transactions.push({
      id: '9bba1c87-5ee8-4e22-9bca-8e597dd07722', type: 'expense', title: 'Groceries', amount: 42.5,
      category: 'Groceries', date: '2026-12-06', paidBy: 'user_1', expenseType: 'Shared Expense',
      paymentMethod: 'UPI', createdAt: '2026-12-06T10:00:00Z', updatedAt: '2026-12-06T10:00:00Z',
    });
    const encrypted = await encryptData(household, 'our shared long passphrase');
    expect(encrypted).not.toContain('Groceries');
    expect(await decryptData(encrypted, 'our shared long passphrase')).toEqual(household);
  });

  it('rejects the wrong passphrase and short encryption keys', async () => {
    const encrypted = await encryptData(emptyHousehold(), 'our shared long passphrase');
    await expect(decryptData(encrypted, 'a different passphrase')).rejects.toThrow('Check the encryption passphrase');
    await expect(encryptData(emptyHousehold(), 'short')).rejects.toBeInstanceOf(GistError);
  });

  it('normalizes a previous unencrypted OURS data file for migration', async () => {
    const old = { version: 1, household: { name: 'Home', currency: 'INR', timezone: 'Asia/Kolkata' }, members: [{ id: 'user_1', name: 'Mohammed' }], transactions: [], budgets: [], savingsGoals: [], settings: { monthlyBudget: 12000 } };
    const normalized = await decryptData(JSON.stringify(old), 'passphrase not used here');
    expect(normalized.app).toBe('OURS');
    expect(normalized.household.members).toHaveLength(1);
    expect(normalized.savingsContributions).toEqual([]);
  });
});

describe('GitHub Gist service against a REST fixture', () => {
  let gist: any;
  let revision: number;
  let createdPublic: boolean | undefined;
  beforeEach(() => {
    revision = 1;
    gist = { id: 'test-gist', description: 'OURS — Mohammed & Dharshini Household Expenses', files: {}, history: [{ version: 'rev-1' }], updated_at: '2026-12-06T00:00:00Z' };
    createdPublic = undefined;
    const storage = () => {
      const values = new Map<string, string>();
      return { getItem: (k: string) => values.get(k) ?? null, setItem: (k: string, v: string) => { values.set(k, v); }, removeItem: (k: string) => { values.delete(k); } };
    };
    vi.stubGlobal('sessionStorage', storage());
    vi.stubGlobal('localStorage', storage());
    vi.stubGlobal('fetch', vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      if (url.endsWith('/user')) return new Response(JSON.stringify({ login: 'test-account' }), { status: 200 });
      if (url.endsWith('/gists?per_page=100')) return new Response(JSON.stringify([]), { status: 200 });
      if (url.endsWith('/gists') && init?.method === 'POST') {
        const body = JSON.parse(String(init.body)); createdPublic = body.public; gist = { ...gist, ...body, history: [{ version: `rev-${revision}` }] };
        return new Response(JSON.stringify(gist), { status: 201 });
      }
      if (url.endsWith('/gists/test-gist') && init?.method === 'PATCH') {
        const body = JSON.parse(String(init.body)); Object.assign(gist.files, body.files); revision += 1; gist.history = [{ version: `rev-${revision}` }]; gist.updated_at = `2026-12-06T00:00:0${revision}Z`;
        return new Response(JSON.stringify(gist), { status: 200 });
      }
      if (url.endsWith('/gists/test-gist')) return new Response(JSON.stringify(gist), { status: 200 });
      return new Response(JSON.stringify({ message: 'not found' }), { status: 404 });
    }));
  });

  it('validates a token, creates an unlisted Gist, and persists encrypted household data', async () => {
    const account = await validateGitHubToken('test-token');
    expect(account.login).toBe('test-account');
    const created = await createGist();
    expect(created.id).toBe('test-gist');
    expect(createdPublic).toBe(false);
    setGistId(created.id);
    const data = emptyHousehold();
    data.transactions.push({ id: '9bba1c87-5ee8-4e22-9bca-8e597dd07722', type: 'expense', title: 'Lunch', amount: 120.5, category: 'Food & Dining', date: '2026-12-06', paidBy: 'user_1', expenseType: 'Shared Expense', paymentMethod: 'UPI', createdAt: '2026-12-06T00:00:00Z', updatedAt: '2026-12-06T00:00:00Z' });
    const saved = await updateGist(data, 'our long shared passphrase');
    expect(saved.data.transactions[0].title).toBe('Lunch');
    expect(gist.files['ours-data.json'].content).not.toContain('Lunch');
    expect((await readGist('our long shared passphrase')).revision).toBe(saved.revision);
    await expect(updateGist(data, 'our long shared passphrase', 'old-revision')).rejects.toMatchObject({ status: 409 });
  });
});
