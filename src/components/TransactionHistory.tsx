import React, { useState, useMemo } from 'react';
import {
  Search,
  Trash2,
  Edit2,
  TrendingDown,
  TrendingUp,
  X,
} from 'lucide-react';
import { HouseholdData, Transaction } from '../types';
import { formatINR, formatDateLabel } from '../utils/formatters';

interface TransactionHistoryProps {
  data: HouseholdData;
  onEditTransaction: (tx: Transaction) => void;
  onDeleteTransaction: (id: string) => void;
}

export const TransactionHistory: React.FC<TransactionHistoryProps> = ({
  data,
  onEditTransaction,
  onDeleteTransaction,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedYear, setSelectedYear] = useState<string>('all');
  const [selectedMonth, setSelectedMonth] = useState<string>('all');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedMember, setSelectedMember] = useState<string>('all');
  const [selectedType, setSelectedType] = useState<string>('all'); // all, expense, income
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // Available years and categories extracted from data
  const { availableYears, availableCategories } = useMemo(() => {
    const years = new Set<string>();
    const categories = new Set<string>();

    for (const t of data.transactions) {
      if (t.date) {
        years.add(t.date.slice(0, 4));
      }
      if (t.category) {
        categories.add(t.category);
      }
    }

    return {
      availableYears: Array.from(years).sort().reverse(),
      availableCategories: Array.from(categories).sort(),
    };
  }, [data.transactions]);

  // Filtered transactions
  const filteredTransactions = useMemo(() => {
    return data.transactions.filter((tx) => {
      // Search filter
      if (searchTerm) {
        const term = searchTerm.toLowerCase();
        const matchesTitle = tx.title.toLowerCase().includes(term);
        const matchesNotes = tx.notes?.toLowerCase().includes(term);
        const matchesCategory = tx.category.toLowerCase().includes(term);
        if (!matchesTitle && !matchesNotes && !matchesCategory) return false;
      }

      // Year filter
      if (selectedYear !== 'all' && !tx.date.startsWith(selectedYear)) {
        return false;
      }

      // Month filter (01 to 12)
      if (selectedMonth !== 'all') {
        const monthPart = tx.date.slice(5, 7);
        if (monthPart !== selectedMonth) return false;
      }

      // Category filter
      if (selectedCategory !== 'all' && tx.category !== selectedCategory) {
        return false;
      }

      // Member filter
      if (selectedMember !== 'all' && tx.paidBy !== selectedMember) {
        return false;
      }

      // Type filter
      if (selectedType !== 'all' && tx.type !== selectedType) {
        return false;
      }

      return true;
    });
  }, [
    data.transactions,
    searchTerm,
    selectedYear,
    selectedMonth,
    selectedCategory,
    selectedMember,
    selectedType,
  ]);

  // Group transactions by date
  const groupedTransactions = useMemo(() => {
    const groups: Record<string, Transaction[]> = {};
    // Sort descending by date
    const sorted = [...filteredTransactions].sort(
      (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime() || b.createdAt.localeCompare(a.createdAt)
    );

    for (const tx of sorted) {
      if (!groups[tx.date]) {
        groups[tx.date] = [];
      }
      groups[tx.date].push(tx);
    }

    return groups;
  }, [filteredTransactions]);

  const totalFilteredExpense = filteredTransactions
    .filter((t) => t.type === 'expense')
    .reduce((sum, t) => sum + t.amount, 0);

  const totalFilteredIncome = filteredTransactions
    .filter((t) => t.type === 'income')
    .reduce((sum, t) => sum + t.amount, 0);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      <div>
        <h1 style={{ fontSize: '20px', fontWeight: 700, color: 'var(--text-main)', marginBottom: '4px' }}>
          Transaction History
        </h1>
        <p style={{ fontSize: '13px', color: 'var(--text-muted)' }}>
          Search, filter, and review all household activity.
        </p>
      </div>

      {/* Search Input */}
      <div style={{ position: 'relative' }}>
        <Search
          size={18}
          color="var(--text-muted)"
          style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)' }}
        />
        <input
          type="text"
          placeholder="Search transactions, notes, categories..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          style={{ paddingLeft: '40px', paddingRight: searchTerm ? '36px' : '16px' }}
        />
        {searchTerm && (
          <button
            onClick={() => setSearchTerm('')}
            style={{
              position: 'absolute',
              right: '12px',
              top: '50%',
              transform: 'translateY(-50%)',
              color: 'var(--text-muted)',
            }}
          >
            <X size={16} />
          </button>
        )}
      </div>

      {/* Filter Row */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(110px, 1fr))',
          gap: '8px',
        }}
      >
        {/* Year Filter */}
        <select
          value={selectedYear}
          onChange={(e) => setSelectedYear(e.target.value)}
          style={{ padding: '8px 12px', fontSize: '13px' }}
        >
          <option value="all">All Years</option>
          {availableYears.map((y) => (
            <option key={y} value={y}>
              {y}
            </option>
          ))}
        </select>

        {/* Type Filter */}
        <select
          value={selectedType}
          onChange={(e) => setSelectedType(e.target.value)}
          style={{ padding: '8px 12px', fontSize: '13px' }}
        >
          <option value="all">All Types</option>
          <option value="expense">Expenses</option>
          <option value="income">Income</option>
        </select>

        {/* Member Filter */}
        <select
          value={selectedMember}
          onChange={(e) => setSelectedMember(e.target.value)}
          style={{ padding: '8px 12px', fontSize: '13px' }}
        >
          <option value="all">All Members</option>
          <option value="user_1">Mohammed</option>
          <option value="user_2">Dharshini</option>
        </select>

        {/* Month Filter */}
        <select
          value={selectedMonth}
          onChange={(e) => setSelectedMonth(e.target.value)}
          style={{ padding: '8px 12px', fontSize: '13px' }}
        >
          <option value="all">All Months</option>
          <option value="01">January</option>
          <option value="02">February</option>
          <option value="03">March</option>
          <option value="04">April</option>
          <option value="05">May</option>
          <option value="06">June</option>
          <option value="07">July</option>
          <option value="08">August</option>
          <option value="09">September</option>
          <option value="10">October</option>
          <option value="11">November</option>
          <option value="12">December</option>
        </select>

        {/* Category Filter */}
        <select
          value={selectedCategory}
          onChange={(e) => setSelectedCategory(e.target.value)}
          style={{ padding: '8px 12px', fontSize: '13px' }}
        >
          <option value="all">All Categories</option>
          {availableCategories.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      </div>

      {/* Summary of Filtered Results */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          padding: '12px 16px',
          backgroundColor: 'var(--bg-card)',
          borderRadius: 'var(--border-radius-md)',
          border: '1px solid var(--border-color)',
          fontSize: '13px',
        }}
      >
        <span style={{ color: 'var(--text-muted)' }}>
          {filteredTransactions.length} transaction{filteredTransactions.length === 1 ? '' : 's'}
        </span>
        <div style={{ display: 'flex', gap: '14px', fontWeight: 600 }}>
          {totalFilteredExpense > 0 && (
            <span style={{ color: 'var(--negative)' }}>
              - {formatINR(totalFilteredExpense)}
            </span>
          )}
          {totalFilteredIncome > 0 && (
            <span style={{ color: 'var(--positive)' }}>
              + {formatINR(totalFilteredIncome)}
            </span>
          )}
        </div>
      </div>

      {/* Grouped Transactions List */}
      {Object.keys(groupedTransactions).length === 0 ? (
        <div
          className="card"
          style={{
            textAlign: 'center',
            padding: '40px 20px',
            color: 'var(--text-muted)',
            fontSize: '14px',
          }}
        >
          No transactions match your current search and filters.
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {Object.entries(groupedTransactions).map(([dateStr, items]) => {
            const dayExpense = items
              .filter((i) => i.type === 'expense')
              .reduce((sum, i) => sum + i.amount, 0);

            return (
              <div key={dateStr}>
                {/* Date Group Header */}
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    marginBottom: '8px',
                    padding: '0 4px',
                  }}
                >
                  <span style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-main)' }}>
                    {formatDateLabel(dateStr)}
                  </span>
                  {dayExpense > 0 && (
                    <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                      Total: {formatINR(dayExpense)}
                    </span>
                  )}
                </div>

                {/* Items in this date */}
                <div className="card" style={{ padding: '8px', marginBottom: 0 }}>
                  {items.map((tx, idx) => {
                    const isIncome = tx.type === 'income';
                    const memberName = tx.paidBy === 'user_1' ? 'Mohammed' : 'Dharshini';

                    return (
                      <div
                        key={tx.id}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          padding: '12px',
                          borderRadius: 'var(--border-radius-sm)',
                          borderBottom:
                            idx < items.length - 1 ? '1px solid var(--border-color)' : 'none',
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flex: 1 }}>
                          <div
                            style={{
                              width: '36px',
                              height: '36px',
                              borderRadius: '50%',
                              backgroundColor: isIncome ? 'var(--positive-light)' : 'var(--negative-light)',
                              color: isIncome ? 'var(--positive)' : 'var(--negative)',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              flexShrink: 0,
                            }}
                          >
                            {isIncome ? <TrendingUp size={16} /> : <TrendingDown size={16} />}
                          </div>

                          <div style={{ minWidth: 0, flex: 1 }}>
                            <div
                              style={{
                                fontWeight: 600,
                                fontSize: '14px',
                                color: 'var(--text-main)',
                                overflow: 'hidden',
                                textOverflow: 'ellipsis',
                                whiteSpace: 'nowrap',
                              }}
                            >
                              {tx.title}
                            </div>
                            <div
                              style={{
                                fontSize: '12px',
                                color: 'var(--text-muted)',
                                display: 'flex',
                                flexWrap: 'wrap',
                                gap: '6px',
                                alignItems: 'center',
                              }}
                            >
                              <span>{tx.category}</span>
                              <span>•</span>
                              <span>{memberName}</span>
                              {tx.paymentMethod && (
                                <>
                                  <span>•</span>
                                  <span>{tx.paymentMethod}</span>
                                </>
                              )}
                              {tx.expenseType && (
                                <span
                                  className="badge badge-secondary"
                                  style={{ padding: '2px 6px', fontSize: '10px' }}
                                >
                                  {tx.expenseType.replace(' Expense', '').replace(' Personal', '')}
                                </span>
                              )}
                            </div>
                            {tx.notes && (
                              <div
                                style={{
                                  fontSize: '11px',
                                  color: 'var(--text-light)',
                                  marginTop: '2px',
                                  fontStyle: 'italic',
                                }}
                              >
                                “{tx.notes}”
                              </div>
                            )}
                          </div>
                        </div>

                        {/* Amount & Actions */}
                        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginLeft: '12px' }}>
                          <div style={{ textAlign: 'right' }}>
                            <div
                              style={{
                                fontWeight: 600,
                                fontSize: '15px',
                                color: isIncome ? 'var(--positive)' : 'var(--text-main)',
                              }}
                            >
                              {formatINR(tx.amount, isIncome)}
                            </div>
                          </div>

                          {/* Action Buttons */}
                          <div style={{ display: 'flex', gap: '4px' }}>
                            <button
                              onClick={() => onEditTransaction(tx)}
                              title="Edit"
                              style={{
                                padding: '6px',
                                borderRadius: 'var(--border-radius-sm)',
                                color: 'var(--text-muted)',
                              }}
                            >
                              <Edit2 size={15} />
                            </button>
                            <button
                              onClick={() => setConfirmDeleteId(tx.id)}
                              title="Delete"
                              style={{
                                padding: '6px',
                                borderRadius: 'var(--border-radius-sm)',
                                color: 'var(--negative)',
                              }}
                            >
                              <Trash2 size={15} />
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {confirmDeleteId && (
        <div className="modal-overlay" onClick={() => setConfirmDeleteId(null)}>
          <div
            className="card"
            onClick={(e) => e.stopPropagation()}
            style={{ maxWidth: '360px', width: '90%', padding: '24px', textAlign: 'center' }}
          >
            <h3 style={{ fontSize: '17px', fontWeight: 600, marginBottom: '8px' }}>
              Delete Transaction?
            </h3>
            <p style={{ fontSize: '13px', color: 'var(--text-muted)', marginBottom: '20px' }}>
              Are you sure you want to remove this record? This action will synchronize with our shared storage.
            </p>
            <div style={{ display: 'flex', gap: '10px' }}>
              <button
                className="btn-secondary"
                style={{ flex: 1 }}
                onClick={() => setConfirmDeleteId(null)}
              >
                Cancel
              </button>
              <button
                className="btn-primary"
                style={{ flex: 1, backgroundColor: 'var(--negative)' }}
                onClick={() => {
                  onDeleteTransaction(confirmDeleteId);
                  setConfirmDeleteId(null);
                }}
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
