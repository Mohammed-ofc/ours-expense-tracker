import { HouseholdData, Transaction, Budget, SavingsGoal } from '../../src/types';

export function validateHouseholdData(data: unknown): { valid: boolean; error?: string; sanitized?: HouseholdData } {
  if (!data || typeof data !== 'object') {
    return { valid: false, error: 'Data must be a non-empty JSON object' };
  }

  const d = data as Record<string, unknown>;

  if (typeof d.version !== 'number') {
    return { valid: false, error: 'Missing or invalid version number' };
  }

  if (!d.household || typeof d.household !== 'object') {
    return { valid: false, error: 'Missing household details' };
  }

  if (!Array.isArray(d.members) || d.members.length === 0) {
    return { valid: false, error: 'Members must be an array with at least one member' };
  }

  if (!Array.isArray(d.transactions)) {
    return { valid: false, error: 'Transactions must be an array' };
  }

  if (!Array.isArray(d.budgets)) {
    return { valid: false, error: 'Budgets must be an array' };
  }

  if (!Array.isArray(d.savingsGoals)) {
    return { valid: false, error: 'SavingsGoals must be an array' };
  }

  if (!d.settings || typeof d.settings !== 'object') {
    return { valid: false, error: 'Settings must be an object' };
  }

  // Basic validation of transactions to ensure amounts and UUIDs are clean
  const sanitizedTransactions: Transaction[] = [];
  for (const item of d.transactions) {
    if (!item || typeof item !== 'object') continue;
    const t = item as Record<string, unknown>;
    if (!t.id || typeof t.id !== 'string') continue;
    if (typeof t.amount !== 'number' || isNaN(t.amount) || t.amount < 0) continue;
    if (!t.title || typeof t.title !== 'string') continue;
    if (!t.date || typeof t.date !== 'string') continue;

    sanitizedTransactions.push({
      id: String(t.id),
      type: t.type === 'income' ? 'income' : 'expense',
      title: String(t.title).trim().slice(0, 200),
      amount: Math.round(t.amount * 100) / 100,
      category: String(t.category || 'Other') as any,
      date: String(t.date),
      paidBy: t.paidBy === 'user_2' ? 'user_2' : 'user_1',
      expenseType: t.expenseType as any,
      paymentMethod: String(t.paymentMethod || 'UPI') as any,
      notes: t.notes ? String(t.notes).slice(0, 500) : undefined,
      createdAt: String(t.createdAt || new Date().toISOString()),
      updatedAt: String(t.updatedAt || new Date().toISOString()),
    });
  }

  const sanitized: HouseholdData = {
    version: d.version,
    household: {
      name: String((d.household as any).name || 'Ours'),
      currency: String((d.household as any).currency || 'INR'),
      timezone: String((d.household as any).timezone || 'Asia/Kolkata'),
    },
    members: [
      { id: 'user_1', name: 'Mohammed' },
      { id: 'user_2', name: 'Dharshini' },
    ],
    transactions: sanitizedTransactions,
    budgets: d.budgets as Budget[],
    savingsGoals: d.savingsGoals as SavingsGoal[],
    settings: {
      monthlyBudget: Number((d.settings as any).monthlyBudget || 30000),
      mohammedBudget: (d.settings as any).mohammedBudget ? Number((d.settings as any).mohammedBudget) : undefined,
      dharshiniBudget: (d.settings as any).dharshiniBudget ? Number((d.settings as any).dharshiniBudget) : undefined,
      sharedBudget: (d.settings as any).sharedBudget ? Number((d.settings as any).sharedBudget) : undefined,
    },
    updatedAt: new Date().toISOString(),
  };

  return { valid: true, sanitized };
}
