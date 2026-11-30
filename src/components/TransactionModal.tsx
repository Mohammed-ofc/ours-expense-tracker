import React, { useState } from 'react';
import { X, Check } from 'lucide-react';
import {
  Transaction,
  TransactionType,
  ExpenseCategory,
  IncomeCategory,
  ExpenseType,
  PaymentMethod,
  MemberId,
} from '../types';
import { generateUUID } from '../utils/formatters';

interface TransactionModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (transaction: Transaction) => void;
  initialTransaction?: Transaction | null;
}

const EXPENSE_CATEGORIES: ExpenseCategory[] = [
  'Food & Dining',
  'Groceries',
  'Shopping',
  'Transportation',
  'Fuel',
  'Rent',
  'Electricity & Bills',
  'Internet & Mobile',
  'Entertainment',
  'Healthcare',
  'Travel',
  'Gifts',
  'Personal Care',
  'Education',
  'Home & Maintenance',
  'Other',
];

const INCOME_CATEGORIES: IncomeCategory[] = [
  'Salary',
  'Freelance',
  'Business',
  'Bonus',
  'Gift',
  'Other',
];

const PAYMENT_METHODS: PaymentMethod[] = [
  'UPI',
  'Debit Card',
  'Credit Card',
  'Bank Transfer',
  'Cash',
  'Other',
];

export const TransactionModal: React.FC<TransactionModalProps> = ({
  isOpen,
  onClose,
  onSave,
  initialTransaction,
}) => {
  const [type, setType] = useState<TransactionType>(initialTransaction?.type || 'expense');
  const [title, setTitle] = useState(initialTransaction?.title || '');
  const [amount, setAmount] = useState(initialTransaction ? String(initialTransaction.amount) : '');
  const [category, setCategory] = useState<string>(
    initialTransaction?.category || (type === 'expense' ? 'Food & Dining' : 'Salary')
  );
  const [date, setDate] = useState(
    initialTransaction?.date || new Date().toISOString().split('T')[0]
  );
  const [paidBy, setPaidBy] = useState<MemberId>(initialTransaction?.paidBy || 'user_1');
  const [expenseType, setExpenseType] = useState<ExpenseType>(
    initialTransaction?.expenseType || 'Shared Expense'
  );
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>(
    initialTransaction?.paymentMethod || 'UPI'
  );
  const [notes, setNotes] = useState(initialTransaction?.notes || '');
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleTypeChange = (newType: TransactionType) => {
    setType(newType);
    if (newType === 'expense') {
      setCategory('Food & Dining');
    } else {
      setCategory('Salary');
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const numAmount = parseFloat(amount);

    if (!title.trim()) {
      setError('Please provide a title or description.');
      return;
    }
    if (isNaN(numAmount) || numAmount <= 0) {
      setError('Please enter a valid positive amount.');
      return;
    }

    const transaction: Transaction = {
      id: initialTransaction ? initialTransaction.id : generateUUID(),
      type,
      title: title.trim(),
      amount: Math.round(numAmount * 100) / 100,
      category: category as any,
      date,
      paidBy,
      expenseType: type === 'expense' ? expenseType : undefined,
      paymentMethod,
      notes: notes.trim() ? notes.trim() : undefined,
      createdAt: initialTransaction?.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    onSave(transaction);
    onClose();
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        {/* Header */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: '20px',
          }}
        >
          <h2 style={{ fontSize: '18px', fontWeight: 600 }}>
            {initialTransaction ? 'Edit Transaction' : 'Record Transaction'}
          </h2>
          <button
            onClick={onClose}
            style={{
              padding: '6px',
              borderRadius: '50%',
              backgroundColor: 'var(--bg-main)',
              color: 'var(--text-muted)',
            }}
          >
            <X size={20} />
          </button>
        </div>

        {error && (
          <div
            style={{
              backgroundColor: 'var(--negative-light)',
              color: 'var(--negative)',
              padding: '10px 14px',
              borderRadius: 'var(--border-radius-md)',
              fontSize: '13px',
              marginBottom: '16px',
            }}
          >
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {/* Transaction Type Tabs */}
          <div
            style={{
              display: 'flex',
              backgroundColor: 'var(--bg-main)',
              padding: '4px',
              borderRadius: 'var(--border-radius-md)',
              gap: '4px',
            }}
          >
            <button
              type="button"
              onClick={() => handleTypeChange('expense')}
              style={{
                flex: 1,
                padding: '10px',
                borderRadius: '10px',
                fontWeight: 600,
                fontSize: '14px',
                backgroundColor: type === 'expense' ? '#ffffff' : 'transparent',
                color: type === 'expense' ? 'var(--negative)' : 'var(--text-muted)',
                boxShadow: type === 'expense' ? 'var(--shadow-subtle)' : 'none',
              }}
            >
              Expense
            </button>
            <button
              type="button"
              onClick={() => handleTypeChange('income')}
              style={{
                flex: 1,
                padding: '10px',
                borderRadius: '10px',
                fontWeight: 600,
                fontSize: '14px',
                backgroundColor: type === 'income' ? '#ffffff' : 'transparent',
                color: type === 'income' ? 'var(--positive)' : 'var(--text-muted)',
                boxShadow: type === 'income' ? 'var(--shadow-subtle)' : 'none',
              }}
            >
              Income
            </button>
          </div>

          {/* Amount and Title */}
          <div>
            <label style={{ display: 'block', fontSize: '13px', color: 'var(--text-muted)', marginBottom: '6px' }}>
              Amount (₹)
            </label>
            <input
              type="number"
              step="any"
              placeholder="0.00"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              style={{
                fontSize: '24px',
                fontWeight: '700',
                color: type === 'expense' ? 'var(--negative)' : 'var(--positive)',
                padding: '12px 16px',
              }}
              autoFocus
            />
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '13px', color: 'var(--text-muted)', marginBottom: '6px' }}>
              Description / Title
            </label>
            <input
              type="text"
              placeholder="e.g. Swiggy Dinner, Groceries, WiFi Bill"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </div>

          {/* Member Selection */}
          <div>
            <label style={{ display: 'block', fontSize: '13px', color: 'var(--text-muted)', marginBottom: '6px' }}>
              {type === 'expense' ? 'Paid By' : 'Received By'}
            </label>
            <div style={{ display: 'flex', gap: '10px' }}>
              <button
                type="button"
                onClick={() => {
                  setPaidBy('user_1');
                  if (type === 'expense' && expenseType !== 'Shared Expense') {
                    setExpenseType('Mohammed Personal');
                  }
                }}
                style={{
                  flex: 1,
                  padding: '12px',
                  borderRadius: 'var(--border-radius-md)',
                  border: paidBy === 'user_1' ? '2px solid var(--primary)' : '1px solid var(--border-color)',
                  backgroundColor: paidBy === 'user_1' ? 'var(--primary-light)' : '#ffffff',
                  fontWeight: 600,
                  fontSize: '14px',
                  color: paidBy === 'user_1' ? 'var(--primary)' : 'var(--text-main)',
                }}
              >
                Mohammed
              </button>
              <button
                type="button"
                onClick={() => {
                  setPaidBy('user_2');
                  if (type === 'expense' && expenseType !== 'Shared Expense') {
                    setExpenseType('Dharshini Personal');
                  }
                }}
                style={{
                  flex: 1,
                  padding: '12px',
                  borderRadius: 'var(--border-radius-md)',
                  border: paidBy === 'user_2' ? '2px solid var(--primary)' : '1px solid var(--border-color)',
                  backgroundColor: paidBy === 'user_2' ? 'var(--primary-light)' : '#ffffff',
                  fontWeight: 600,
                  fontSize: '14px',
                  color: paidBy === 'user_2' ? 'var(--primary)' : 'var(--text-main)',
                }}
              >
                Dharshini
              </button>
            </div>
          </div>

          {/* Expense Classification (Only for Expenses) */}
          {type === 'expense' && (
            <div>
              <label style={{ display: 'block', fontSize: '13px', color: 'var(--text-muted)', marginBottom: '6px' }}>
                Classification
              </label>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '8px' }}>
                {[
                  { id: 'Shared Expense', label: 'Shared' },
                  { id: 'Mohammed Personal', label: 'Mohammed' },
                  { id: 'Dharshini Personal', label: 'Dharshini' },
                ].map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setExpenseType(item.id as ExpenseType)}
                    style={{
                      padding: '10px 6px',
                      borderRadius: 'var(--border-radius-md)',
                      fontSize: '12px',
                      fontWeight: 600,
                      border: expenseType === item.id ? '2px solid var(--primary)' : '1px solid var(--border-color)',
                      backgroundColor: expenseType === item.id ? 'var(--primary-light)' : '#ffffff',
                      color: expenseType === item.id ? 'var(--primary)' : 'var(--text-muted)',
                    }}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Category & Payment Method */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
            <div>
              <label style={{ display: 'block', fontSize: '13px', color: 'var(--text-muted)', marginBottom: '6px' }}>
                Category
              </label>
              <select value={category} onChange={(e) => setCategory(e.target.value)}>
                {type === 'expense'
                  ? EXPENSE_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))
                  : INCOME_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
              </select>
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '13px', color: 'var(--text-muted)', marginBottom: '6px' }}>
                Payment Method
              </label>
              <select
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
              >
                {PAYMENT_METHODS.map((pm) => (
                  <option key={pm} value={pm}>
                    {pm}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Date & Notes */}
          <div>
            <label style={{ display: 'block', fontSize: '13px', color: 'var(--text-muted)', marginBottom: '6px' }}>
              Date
            </label>
            <input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '13px', color: 'var(--text-muted)', marginBottom: '6px' }}>
              Notes (Optional)
            </label>
            <textarea
              rows={2}
              placeholder="Add extra context or split details..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              style={{ resize: 'none' }}
            />
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            className="btn-primary"
            style={{
              marginTop: '10px',
              padding: '14px',
              fontSize: '15px',
              borderRadius: 'var(--border-radius-md)',
            }}
          >
            <Check size={18} />
            <span>{initialTransaction ? 'Update Transaction' : 'Save Transaction'}</span>
          </button>
        </form>
      </div>
    </div>
  );
};
