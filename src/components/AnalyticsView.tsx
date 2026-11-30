import React, { useMemo, useState } from 'react';
import { HouseholdData } from '../types';
import { formatINR } from '../utils/formatters';
import { Award } from 'lucide-react';

interface AnalyticsViewProps {
  data: HouseholdData;
}

export const AnalyticsView: React.FC<AnalyticsViewProps> = ({ data }) => {
  const [selectedMonth, setSelectedMonth] = useState<string>(() => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  });

  // Extract available months from transaction data
  const availableMonths = useMemo(() => {
    const months = new Set<string>();
    for (const t of data.transactions) {
      if (t.date && t.date.length >= 7) {
        months.add(t.date.slice(0, 7));
      }
    }
    const current = `${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, '0')}`;
    months.add(current);
    return Array.from(months).sort().reverse();
  }, [data.transactions]);

  // Current month's transactions
  const monthTransactions = useMemo(() => {
    return data.transactions.filter((t) => t.date.startsWith(selectedMonth));
  }, [data.transactions, selectedMonth]);

  // Financial summary
  const summary = useMemo(() => {
    let income = 0;
    let expenses = 0;
    let mohammedExpense = 0;
    let dharshiniExpense = 0;
    let sharedExpense = 0;
    let mohammedIncome = 0;
    let dharshiniIncome = 0;

    const categoryMap: Record<string, number> = {};

    for (const t of monthTransactions) {
      if (t.type === 'income') {
        income += t.amount;
        if (t.paidBy === 'user_1') mohammedIncome += t.amount;
        else dharshiniIncome += t.amount;
      } else {
        expenses += t.amount;
        categoryMap[t.category] = (categoryMap[t.category] || 0) + t.amount;

        if (t.expenseType === 'Mohammed Personal') {
          mohammedExpense += t.amount;
        } else if (t.expenseType === 'Dharshini Personal') {
          dharshiniExpense += t.amount;
        } else {
          sharedExpense += t.amount;
        }
      }
    }

    const categoriesSorted = Object.entries(categoryMap)
      .map(([name, amount]) => ({ name, amount }))
      .sort((a, b) => b.amount - a.amount);

    const highestCategory = categoriesSorted[0] || null;

    // Days in this month
    const [yearStr, monthStr] = selectedMonth.split('-');
    const daysInMonth = new Date(parseInt(yearStr), parseInt(monthStr), 0).getDate();
    const averageDailyExpense = expenses / (daysInMonth || 30);
    const monthlySavings = income - expenses;

    return {
      income,
      expenses,
      mohammedExpense,
      dharshiniExpense,
      sharedExpense,
      mohammedIncome,
      dharshiniIncome,
      categoriesSorted,
      highestCategory,
      averageDailyExpense,
      monthlySavings,
    };
  }, [monthTransactions, selectedMonth]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h1 style={{ fontSize: '20px', fontWeight: 700, color: 'var(--text-main)', marginBottom: '4px' }}>
            Financial Analytics
          </h1>
          <p style={{ fontSize: '13px', color: 'var(--text-muted)' }}>
            Deep dive into your household spending and savings trends.
          </p>
        </div>

        {/* Month selector dropdown */}
        <select
          value={selectedMonth}
          onChange={(e) => setSelectedMonth(e.target.value)}
          style={{ width: 'auto', padding: '8px 12px', fontSize: '13px' }}
        >
          {availableMonths.map((m) => {
            const [y, mon] = m.split('-');
            const d = new Date(parseInt(y), parseInt(mon) - 1);
            const label = d.toLocaleString('default', { month: 'short', year: 'numeric' });
            return (
              <option key={m} value={m}>
                {label}
              </option>
            );
          })}
        </select>
      </div>

      {/* Highlights Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
        <div className="card" style={{ marginBottom: 0, padding: '16px' }}>
          <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Monthly Savings</span>
          <div
            style={{
              fontSize: '20px',
              fontWeight: 700,
              color: summary.monthlySavings >= 0 ? 'var(--positive)' : 'var(--negative)',
              marginTop: '4px',
            }}
          >
            {formatINR(summary.monthlySavings)}
          </div>
          <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
            {summary.income > 0 ? `${((summary.monthlySavings / summary.income) * 100).toFixed(0)}% of income saved` : '0% saved'}
          </span>
        </div>

        <div className="card" style={{ marginBottom: 0, padding: '16px' }}>
          <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Average Daily Spend</span>
          <div style={{ fontSize: '20px', fontWeight: 700, color: 'var(--text-main)', marginTop: '4px' }}>
            {formatINR(summary.averageDailyExpense)}
          </div>
          <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Per day across month</span>
        </div>
      </div>

      {/* Highest Expense Category banner */}
      {summary.highestCategory && (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '12px',
            padding: '14px 18px',
            backgroundColor: 'var(--secondary-light)',
            borderRadius: 'var(--border-radius-md)',
            border: '1px solid var(--border-color)',
          }}
        >
          <Award size={24} color="#8c7255" />
          <div>
            <div style={{ fontSize: '12px', color: '#8c7255', fontWeight: 500 }}>
              Highest Spending Category
            </div>
            <div style={{ fontSize: '15px', fontWeight: 700, color: 'var(--text-main)' }}>
              {summary.highestCategory.name} — {formatINR(summary.highestCategory.amount)}
            </div>
          </div>
        </div>
      )}

      {/* Income vs Expense Card */}
      <div className="card">
        <h2 style={{ fontSize: '15px', fontWeight: 600, marginBottom: '14px' }}>
          Income vs Expenses
        </h2>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px', marginBottom: '4px' }}>
              <span style={{ color: 'var(--positive)', fontWeight: 600 }}>Total Income</span>
              <span style={{ fontWeight: 600 }}>{formatINR(summary.income)}</span>
            </div>
            <div className="progress-bar-container">
              <div
                className="progress-bar-fill"
                style={{
                  width: `${summary.income > 0 ? 100 : 0}%`,
                  backgroundColor: 'var(--positive)',
                }}
              />
            </div>
          </div>

          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px', marginBottom: '4px' }}>
              <span style={{ color: 'var(--negative)', fontWeight: 600 }}>Total Expenses</span>
              <span style={{ fontWeight: 600 }}>{formatINR(summary.expenses)}</span>
            </div>
            <div className="progress-bar-container">
              <div
                className="progress-bar-fill"
                style={{
                  width: `${summary.income > 0 ? Math.min((summary.expenses / summary.income) * 100, 100) : 0}%`,
                  backgroundColor: 'var(--negative)',
                }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Couple Spending Share (Shared vs Personal) */}
      <div className="card">
        <h2 style={{ fontSize: '15px', fontWeight: 600, marginBottom: '14px' }}>
          Shared vs Personal Expenses
        </h2>

        <div style={{ display: 'flex', height: '14px', borderRadius: '8px', overflow: 'hidden', marginBottom: '14px' }}>
          <div
            title="Shared"
            style={{
              width: `${summary.expenses > 0 ? (summary.sharedExpense / summary.expenses) * 100 : 0}%`,
              backgroundColor: 'var(--primary)',
            }}
          />
          <div
            title="Mohammed Personal"
            style={{
              width: `${summary.expenses > 0 ? (summary.mohammedExpense / summary.expenses) * 100 : 0}%`,
              backgroundColor: '#6b8299',
            }}
          />
          <div
            title="Dharshini Personal"
            style={{
              width: `${summary.expenses > 0 ? (summary.dharshiniExpense / summary.expenses) * 100 : 0}%`,
              backgroundColor: '#d99878',
            }}
          />
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '8px', fontSize: '12px' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
              <div style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: 'var(--primary)' }} />
              <span style={{ color: 'var(--text-muted)' }}>Shared</span>
            </div>
            <div style={{ fontWeight: 600, marginTop: '2px' }}>{formatINR(summary.sharedExpense)}</div>
          </div>

          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
              <div style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: '#6b8299' }} />
              <span style={{ color: 'var(--text-muted)' }}>Mohammed</span>
            </div>
            <div style={{ fontWeight: 600, marginTop: '2px' }}>{formatINR(summary.mohammedExpense)}</div>
          </div>

          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
              <div style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: '#d99878' }} />
              <span style={{ color: 'var(--text-muted)' }}>Dharshini</span>
            </div>
            <div style={{ fontWeight: 600, marginTop: '2px' }}>{formatINR(summary.dharshiniExpense)}</div>
          </div>
        </div>
      </div>

      {/* Category Wise Expense Breakdown */}
      <div className="card">
        <h2 style={{ fontSize: '15px', fontWeight: 600, marginBottom: '16px' }}>
          Category-wise Expense Breakdown
        </h2>

        {summary.categoriesSorted.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '20px', color: 'var(--text-muted)', fontSize: '13px' }}>
            No expenses recorded for this month.
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            {summary.categoriesSorted.map((cat) => {
              const pct = summary.expenses > 0 ? (cat.amount / summary.expenses) * 100 : 0;
              return (
                <div key={cat.name}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px', marginBottom: '4px' }}>
                    <span style={{ fontWeight: 500 }}>{cat.name}</span>
                    <span style={{ fontWeight: 600, color: 'var(--text-main)' }}>
                      {formatINR(cat.amount)} <span style={{ color: 'var(--text-muted)', fontWeight: 400 }}>({pct.toFixed(1)}%)</span>
                    </span>
                  </div>
                  <div className="progress-bar-container">
                    <div
                      className="progress-bar-fill"
                      style={{
                        width: `${pct}%`,
                        backgroundColor: 'var(--primary)',
                      }}
                    />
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
