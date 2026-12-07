export type MemberId = 'user_1' | 'user_2';

export interface Member {
  id: MemberId;
  name: string;
}

export type ExpenseCategory =
  | 'Food & Dining'
  | 'Groceries'
  | 'Shopping'
  | 'Transportation'
  | 'Fuel'
  | 'Rent'
  | 'Electricity & Bills'
  | 'Internet & Mobile'
  | 'Entertainment'
  | 'Healthcare'
  | 'Travel'
  | 'Gifts'
  | 'Personal Care'
  | 'Education'
  | 'Home & Maintenance'
  | 'EMI'
  | 'Family/Home'
  | 'Other';

export type IncomeCategory =
  | 'Salary'
  | 'Freelance'
  | 'Business'
  | 'Bonus'
  | 'Gift'
  | 'Other';

export type ExpenseType = 'Mohammed Personal' | 'Dharshini Personal' | 'Shared Expense';

export type PaymentMethod =
  | 'Cash'
  | 'UPI'
  | 'Debit Card'
  | 'Credit Card'
  | 'Bank Transfer'
  | 'Other';

export type TransactionType = 'expense' | 'income';

export interface Transaction {
  id: string; // UUID
  type: TransactionType;
  title: string;
  amount: number;
  category: ExpenseCategory | IncomeCategory;
  date: string; // YYYY-MM-DD
  paidBy: MemberId; // user_1 (Mohammed) or user_2 (Dharshini)
  expenseType?: ExpenseType; // relevant for expenses
  paymentMethod: PaymentMethod;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Budget {
  id: string;
  category?: ExpenseCategory; // if undefined or "Total", it's overall or specific
  memberId?: MemberId | 'shared'; // user_1, user_2, shared, or overall
  monthlyLimit: number;
  name: string;
}

export interface SavingsGoal {
  id: string;
  title: string;
  targetAmount: number;
  currentAmount: number;
  targetDate: string; // YYYY-MM-DD
  description?: string;
  emoji: string;
  contributions?: {
    id: string;
    memberId: MemberId;
    amount: number;
    date: string;
    note?: string;
  }[];
  createdAt: string;
  updatedAt: string;
}

export type InvestmentType = 'Gold' | 'Silver' | 'SIP' | 'Stocks' | 'RD' | 'FD' | 'Mutual Fund' | 'Other';
export interface Investment {
  id: string;
  name: string;
  type: InvestmentType;
  amount: number;
  date: string;
  memberId: MemberId;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface HouseholdSettings {
  monthlyBudget: number;
  mohammedBudget?: number;
  dharshiniBudget?: number;
  sharedBudget?: number;
}

export interface HouseholdData {
  app: 'OURS';
  version: number;
  household: {
    name: string;
    members: Member[];
    currency: string;
    timezone: string;
  };
  transactions: Transaction[];
  budgets: Budget[];
  savingsGoals: SavingsGoal[];
  investments?: Investment[];
  savingsContributions: { id: string; goalId: string; memberId: MemberId; amount: number; date: string; note?: string }[];
  settings: HouseholdSettings;
  updatedAt: string;
}
