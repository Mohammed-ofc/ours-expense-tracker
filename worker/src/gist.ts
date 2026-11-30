import { HouseholdData } from '../../src/types';

export const INITIAL_HOUSEHOLD_DATA: HouseholdData = {
  version: 1,
  household: {
    name: 'Ours',
    currency: 'INR',
    timezone: 'Asia/Kolkata',
  },
  members: [
    {
      id: 'user_1',
      name: 'Mohammed',
    },
    {
      id: 'user_2',
      name: 'Dharshini',
    },
  ],
  transactions: [],
  budgets: [],
  savingsGoals: [],
  settings: {
    monthlyBudget: 30000,
    mohammedBudget: 10000,
    dharshiniBudget: 10000,
    sharedBudget: 10000,
  },
  updatedAt: new Date().toISOString(),
};

export interface GistResponse {
  data: HouseholdData;
  revision: string; // ETag or commit SHA
}

export class GistClient {
  private token: string;
  private gistId: string;
  private filename: string;

  constructor(token: string, gistId: string, filename: string = 'ours-data.json') {
    this.token = token;
    this.gistId = gistId;
    this.filename = filename;
  }

  private get headers(): HeadersInit {
    return {
      Authorization: `Bearer ${this.token}`,
      Accept: 'application/vnd.github.v3+json',
      'User-Agent': 'Ours-Expense-Tracker',
    };
  }

  // Fetch current Gist content and revision
  async getData(): Promise<GistResponse> {
    const url = `https://api.github.com/gists/${this.gistId}`;
    const res = await fetch(url, {
      method: 'GET',
      headers: this.headers,
    });

    if (res.status === 404) {
      throw new Error('Gist not found. Verify GIST_ID.');
    }

    if (res.status === 401 || res.status === 403) {
      const remaining = res.headers.get('x-ratelimit-remaining');
      if (remaining === '0') {
        throw new Error('GitHub API rate limit exceeded. Please wait a few minutes.');
      }
      throw new Error('GitHub authorization failed. Verify GITHUB_TOKEN permissions.');
    }

    if (!res.ok) {
      throw new Error(`GitHub Gist API error: ${res.status} ${res.statusText}`);
    }

    const gist: any = await res.json();
    const etag = res.headers.get('etag') || gist.history?.[0]?.version || String(Date.now());
    const file = gist.files?.[this.filename];

    if (!file || !file.content) {
      // File does not exist yet inside this Gist; initialize it!
      await this.saveData(INITIAL_HOUSEHOLD_DATA, undefined);
      return {
        data: INITIAL_HOUSEHOLD_DATA,
        revision: etag,
      };
    }

    try {
      const parsed = JSON.parse(file.content);
      return {
        data: parsed,
        revision: etag,
      };
    } catch (err) {
      throw new Error('Malformed JSON stored in Gist.');
    }
  }

  // Update Gist data with optimistic concurrency check
  async saveData(data: HouseholdData, expectedRevision?: string): Promise<{ revision: string }> {
    // If expectedRevision is given, fetch latest revision to check for conflicts
    if (expectedRevision) {
      const current = await this.getData();
      // Compare etags or commit versions
      if (current.revision !== expectedRevision) {
        const error: any = new Error('Conflict: Data was modified by another session.');
        error.isConflict = true;
        error.latestData = current.data;
        error.latestRevision = current.revision;
        throw error;
      }
    }

    data.updatedAt = new Date().toISOString();
    const content = JSON.stringify(data, null, 2);

    const url = `https://api.github.com/gists/${this.gistId}`;
    const res = await fetch(url, {
      method: 'PATCH',
      headers: {
        ...this.headers,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        description: 'OURS — Couple Expense Tracker Data Store',
        files: {
          [this.filename]: {
            content,
          },
        },
      }),
    });

    if (!res.ok) {
      const errText = await res.text();
      throw new Error(`Failed to update Gist: ${res.status} ${errText}`);
    }

    const result: any = await res.json();
    const newRevision = res.headers.get('etag') || result.history?.[0]?.version || String(Date.now());

    return { revision: newRevision };
  }
}
