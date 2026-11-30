import { describe, it, expect } from 'vitest';
import { validateHouseholdData } from './validation';

describe('Household Data Validation', () => {
  it('validates a correct household structure and sanitizes amounts', () => {
    const raw = {
      version: 1,
      household: { name: 'Ours', currency: 'INR', timezone: 'Asia/Kolkata' },
      members: [{ id: 'user_1', name: 'Mohammed' }],
      transactions: [
        {
          id: 'test-123',
          type: 'expense',
          title: 'Grocery Store',
          amount: 450.555,
          category: 'Groceries',
          date: '2026-12-01',
          paidBy: 'user_1',
          paymentMethod: 'UPI',
        },
      ],
      budgets: [],
      savingsGoals: [],
      settings: { monthlyBudget: 30000 },
    };

    const res = validateHouseholdData(raw);
    expect(res.valid).toBe(true);
    expect(res.sanitized?.transactions[0].amount).toBe(450.56); // Rounded to 2 decimals
  });

  it('rejects invalid or corrupted data', () => {
    expect(validateHouseholdData(null).valid).toBe(false);
    expect(validateHouseholdData({ version: 'one' }).valid).toBe(false);
    expect(validateHouseholdData({ version: 1, transactions: 'none' }).valid).toBe(false);
  });
});
