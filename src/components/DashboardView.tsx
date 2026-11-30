import React, { useMemo } from 'react';
import {
  Heart,
  TrendingDown,
  TrendingUp,
  AlertTriangle,
  ArrowRight,
  User,
  Users,
} from 'lucide-react';
import { HouseholdData, Transaction } from '../types';
import { formatINR, formatDateLabel } from '../utils/formatters';

interface DashboardViewProps {
  data: HouseholdData;
  onNavigateTab: (tab: 'home' | 'history' | 'analytics' | 'settings') => void;
  onEditTransaction: (tx: Transaction) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  data,
  onNavigateTab,
  onEditTransaction,
}) => {
  const currentMonthDate = new Date();
  const currentMonthStr = currentMonthDate.toLocaleString('default', {
    month: 'long',
    year: 'numeric',
  });
  const currentMonthPrefix = `${currentMonthDate.getFullYear()}-${String(
    currentMonthDate.getMonth() + 1
  ).padStart(2, '0')}`;

  // Filter this month's transactions
  const monthTransactions = useMemo(() => {
    return data.transactions.filter((t) => t.date.startsWith(currentMonthPrefix));
  }, [data.transactions, currentMonthPrefix]);

  // Aggregate financials
  const { totalIncome, totalExpenses, mohammedSpending, dharshiniSpending, sharedSpending } =
    useMemo(() => {
      let income = 0;
      let expenses = 0;
      let mSpend = 0;
      let dSpend = 0;
      let sSpend = 0;

      for (const t of monthTransactions) {
        if (t.type === 'income') {
          income += t.amount;
        } else {
          expenses += t.amount;
          if (t.expenseType === 'Mohammed Personal') {
            mSpend += t.amount;
          } else if (t.expenseType === 'Dharshini Personal') {
            dSpend += t.amount;
          } else {
            // Shared Expense or default
            sSpend += t.amount;
          }
        }
      }

      return {
        totalIncome: income,
        totalExpenses: expenses,
        mohammedSpending: mSpend,
        dharshiniSpending: dSpend,
        sharedSpending: sSpend,
      };
    }, [monthTransactions]);

  const remainingBalance = totalIncome - totalExpenses;
  const monthlyBudget = data.settings?.monthlyBudget || 30000;
  const budgetUtilization = monthlyBudget > 0 ? (totalExpenses / monthlyBudget) * 100 : 0;
  const isBudgetWarning = budgetUtilization >= 80 && budgetUtilization < 100;
  const isBudgetExceeded = budgetUtilization >= 100;

  // Recent 5 transactions
  const recentTransactions = useMemo(() => {
    return [...data.transactions]
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime() || b.createdAt.localeCompare(a.createdAt))
      .slice(0, 5);
  }, [data.transactions]);

  // Category breakdown for this month
  const categorySpending = useMemo(() => {
    const map: Record<string, number> = {};
    for (const t of monthTransactions) {
      if (t.type === 'expense') {
        map[t.category] = (map[t.category] || 0) + t.amount;
      }
    }
    return Object.entries(map)
      .map(([category, amount]) => ({ category, amount }))
      .sort((a, b) => b.amount - a.amount);
  }, [monthTransactions]);

  // Weekly expense calculation (past 7 days)
  const past7DaysData = useMemo(() => {
    const days: { dateStr: string; label: string; amount: number }[] = [];
    const today = new Date();
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(today.getDate() - i);
      const iso = d.toISOString().split('T')[0];
      const label = d.toLocaleDateString('default', { weekday: 'short' });
      const amount = data.transactions
        .filter((t) => t.type === 'expense' && t.date === iso)
        .reduce((sum, t) => sum + t.amount, 0);
      days.push({ dateStr: iso, label, amount });
    }
    const maxVal = Math.max(...days.map((d) => d.amount), 1);
    return { days, maxVal };
  }, [data.transactions]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* Greeting Header */}
      <div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '4px' }}>
          <h1 style={{ fontSize: '20px', fontWeight: 700, color: 'var(--text-main)' }}>
            Good morning, Mohammed & Dharshini
          </h1>
          <Heart size={18} fill="#D98278" color="#D98278" />
        </div>
        <p style={{ fontSize: '13px', color: 'var(--text-muted)' }}>
          {currentMonthStr} Overview • Household Finances
        </p>
      </div>

      {/* Main Budget Card */}
      <div
        className="card"
        style={{
          background: 'linear-gradient(145deg, #ffffff 0%, #fbfaf7 100%)',
          borderColor: isBudgetExceeded ? 'var(--negative)' : isBudgetWarning ? 'var(--warning)' : 'var(--border-color)',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '14px' }}>
          <div>
            <span style={{ fontSize: '12px', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
              Monthly Household Budget
            </span>
            <div style={{ fontSize: '28px', fontWeight: 700, color: 'var(--text-main)', marginTop: '2px' }}>
              {formatINR(totalExpenses)}
              <span style={{ fontSize: '15px', fontWeight: 400, color: 'var(--text-muted)' }}>
                {' '}
                / {formatINR(monthlyBudget)}
              </span>
            </div>
          </div>
          <span
            className={`badge ${
              isBudgetExceeded ? 'badge-negative' : isBudgetWarning ? 'badge-secondary' : 'badge-primary'
            }`}
          >
            {budgetUtilization.toFixed(0)}% Used
          </span>
        </div>

        {/* Progress bar */}
        <div className="progress-bar-container" style={{ height: '10px', marginBottom: '12px' }}>
          <div
            className="progress-bar-fill"
            style={{
              width: `${Math.min(budgetUtilization, 100)}%`,
              backgroundColor: isBudgetExceeded
                ? 'var(--negative)'
                : isBudgetWarning
                ? 'var(--warning)'
                : 'var(--primary)',
            }}
          />
        </div>

        {isBudgetExceeded && (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              fontSize: '12px',
              color: 'var(--negative)',
              fontWeight: 500,
            }}
          >
            <AlertTriangle size={14} />
            Budget exceeded by {formatINR(totalExpenses - monthlyBudget)}!
          </div>
        )}

        {isBudgetWarning && (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              fontSize: '12px',
              color: 'var(--warning)',
              fontWeight: 500,
            }}
          >
            <AlertTriangle size={14} />
            Approaching limit: Over 80% of monthly budget utilized.
          </div>
        )}

        {/* Bottom stats row */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(3, 1fr)',
            gap: '12px',
            marginTop: '16px',
            paddingTop: '16px',
            borderTop: '1px solid var(--border-color)',
          }}
        >
          <div>
            <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Total Income</span>
            <div style={{ fontSize: '15px', fontWeight: 600, color: 'var(--positive)', marginTop: '2px' }}>
              {formatINR(totalIncome)}
            </div>
          </div>
          <div>
            <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Remaining</span>
            <div
              style={{
                fontSize: '15px',
                fontWeight: 600,
                color: remainingBalance >= 0 ? 'var(--text-main)' : 'var(--negative)',
                marginTop: '2px',
              }}
            >
              {formatINR(remainingBalance)}
            </div>
          </div>
          <div>
            <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Daily Average</span>
            <div style={{ fontSize: '15px', fontWeight: 600, color: 'var(--text-main)', marginTop: '2px' }}>
              {formatINR(totalExpenses / Math.max(currentMonthDate.getDate(), 1))}
            </div>
          </div>
        </div>
      </div>

      {/* Couple Spending Breakdown Cards */}
      <div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
          <h2 style={{ fontSize: '15px', fontWeight: 600, color: 'var(--text-main)' }}>
            Individual & Shared Spending
          </h2>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '10px' }}>
          {/* Mohammed */}
          <div className="card" style={{ padding: '14px', marginBottom: 0 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: 'var(--text-muted)', marginBottom: '6px' }}>
              <User size={14} />
              <span style={{ fontSize: '12px', fontWeight: 500 }}>Mohammed</span>
            </div>
            <div style={{ fontSize: '16px', fontWeight: 700, color: 'var(--text-main)' }}>
              {formatINR(mohammedSpending)}
            </div>
            <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '2px' }}>Personal</div>
          </div>

          {/* Dharshini */}
          <div className="card" style={{ padding: '14px', marginBottom: 0 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: 'var(--text-muted)', marginBottom: '6px' }}>
              <User size={14} />
              <span style={{ fontSize: '12px', fontWeight: 500 }}>Dharshini</span>
            </div>
            <div style={{ fontSize: '16px', fontWeight: 700, color: 'var(--text-main)' }}>
              {formatINR(dharshiniSpending)}
            </div>
            <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '2px' }}>Personal</div>
          </div>

          {/* Shared */}
          <div className="card" style={{ padding: '14px', marginBottom: 0, backgroundColor: 'var(--primary-light)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: 'var(--primary)', marginBottom: '6px' }}>
              <Users size={14} />
              <span style={{ fontSize: '12px', fontWeight: 600 }}>Shared</span>
            </div>
            <div style={{ fontSize: '16px', fontWeight: 700, color: 'var(--primary)' }}>
              {formatINR(sharedSpending)}
            </div>
            <div style={{ fontSize: '11px', color: 'var(--primary)', opacity: 0.8, marginTop: '2px' }}>Together</div>
          </div>
        </div>
      </div>

      {/* Weekly Expense Chart */}
      <div className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
          <h2 style={{ fontSize: '15px', fontWeight: 600, color: 'var(--text-main)' }}>
            Past 7 Days Expenses
          </h2>
          <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Daily Trend</span>
        </div>

        <div
          style={{
            display: 'flex',
            alignItems: 'flex-end',
            justifyContent: 'space-between',
            height: '110px',
            paddingTop: '10px',
          }}
        >
          {past7DaysData.days.map((day, idx) => {
            const heightPercent = Math.max((day.amount / past7DaysData.maxVal) * 100, 6);
            return (
              <div
                key={idx}
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: '6px',
                  flex: 1,
                }}
              >
                <span style={{ fontSize: '10px', color: 'var(--text-muted)' }}>
                  {day.amount > 0 ? `₹${Math.round(day.amount)}` : ''}
                </span>
                <div
                  style={{
                    width: '24px',
                    height: `${heightPercent}%`,
                    backgroundColor: day.amount > 0 ? 'var(--primary)' : 'var(--border-color)',
                    borderRadius: '6px 6px 0 0',
                    transition: 'height 0.3s ease',
                  }}
                />
                <span style={{ fontSize: '11px', color: 'var(--text-muted)', fontWeight: 500 }}>
                  {day.label}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Category Breakdown (Top 4) */}
      {categorySpending.length > 0 && (
        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
            <h2 style={{ fontSize: '15px', fontWeight: 600, color: 'var(--text-main)' }}>
              Top Categories This Month
            </h2>
            <button
              onClick={() => onNavigateTab('analytics')}
              style={{ fontSize: '12px', color: 'var(--primary)', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '2px' }}
            >
              See all <ArrowRight size={14} />
            </button>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {categorySpending.slice(0, 4).map((cat) => {
              const percent = (cat.amount / totalExpenses) * 100;
              return (
                <div key={cat.category}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px', marginBottom: '4px' }}>
                    <span style={{ fontWeight: 500 }}>{cat.category}</span>
                    <span style={{ color: 'var(--text-muted)' }}>
                      {formatINR(cat.amount)} ({percent.toFixed(0)}%)
                    </span>
                  </div>
                  <div className="progress-bar-container">
                    <div
                      className="progress-bar-fill"
                      style={{
                        width: `${percent}%`,
                        backgroundColor: 'var(--primary)',
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Recent Five Transactions */}
      <div className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
          <h2 style={{ fontSize: '15px', fontWeight: 600, color: 'var(--text-main)' }}>
            Recent Transactions
          </h2>
          <button
            onClick={() => onNavigateTab('history')}
            style={{ fontSize: '12px', color: 'var(--primary)', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '2px' }}
          >
            View history <ArrowRight size={14} />
          </button>
        </div>

        {recentTransactions.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '24px 0', color: 'var(--text-muted)', fontSize: '13px' }}>
            No transactions recorded yet. Tap the '+' button below to add your first expense!
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {recentTransactions.map((tx) => {
              const isIncome = tx.type === 'income';
              const memberName = tx.paidBy === 'user_1' ? 'Mohammed' : 'Dharshini';

              return (
                <div
                  key={tx.id}
                  onClick={() => onEditTransaction(tx)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '12px',
                    borderRadius: 'var(--border-radius-md)',
                    backgroundColor: 'var(--bg-main)',
                    cursor: 'pointer',
                    transition: 'var(--transition-smooth)',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <div
                      style={{
                        width: '38px',
                        height: '38px',
                        borderRadius: '50%',
                        backgroundColor: isIncome ? 'var(--positive-light)' : 'var(--negative-light)',
                        color: isIncome ? 'var(--positive)' : 'var(--negative)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      {isIncome ? <TrendingUp size={18} /> : <TrendingDown size={18} />}
                    </div>
                    <div>
                      <div style={{ fontWeight: 600, fontSize: '14px', color: 'var(--text-main)' }}>
                        {tx.title}
                      </div>
                      <div style={{ fontSize: '12px', color: 'var(--text-muted)', display: 'flex', gap: '6px' }}>
                        <span>{tx.category}</span>
                        <span>•</span>
                        <span>{memberName}</span>
                        {tx.expenseType && <span>({tx.expenseType.replace(' Expense', '').replace(' Personal', '')})</span>}
                      </div>
                    </div>
                  </div>

                  <div style={{ textAlign: 'right' }}>
                    <div
                      style={{
                        fontWeight: 600,
                        fontSize: '14px',
                        color: isIncome ? 'var(--positive)' : 'var(--text-main)',
                      }}
                    >
                      {formatINR(tx.amount, isIncome)}
                    </div>
                    <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                      {formatDateLabel(tx.date)}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
