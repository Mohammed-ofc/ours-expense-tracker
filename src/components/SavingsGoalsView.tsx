import React, { useState } from 'react';
import { HouseholdData, SavingsGoal, MemberId } from '../types';
import { formatINR, generateUUID } from '../utils/formatters';
import { Target, Plus, Trash2 } from 'lucide-react';

interface SavingsGoalsProps {
  data: HouseholdData;
  onUpdateGoals: (goals: SavingsGoal[]) => void;
}

export const SavingsGoalsView: React.FC<SavingsGoalsProps> = ({ data, onUpdateGoals }) => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isContributeModalOpen, setIsContributeModalOpen] = useState(false);
  const [selectedGoal, setSelectedGoal] = useState<SavingsGoal | null>(null);

  // New goal form state
  const [title, setTitle] = useState('');
  const [targetAmount, setTargetAmount] = useState('');
  const [currentAmount, setCurrentAmount] = useState('0');
  const [targetDate, setTargetDate] = useState('');
  const [description, setDescription] = useState('');
  const [emoji, setEmoji] = useState('✈️');

  // Contribution state
  const [contribAmount, setContribAmount] = useState('');
  const [contribMember, setContribMember] = useState<MemberId>('user_1');
  const [contribNote, setContribNote] = useState('');

  const handleCreateGoal = (e: React.FormEvent) => {
    e.preventDefault();
    const tAmt = parseFloat(targetAmount);
    const cAmt = parseFloat(currentAmount) || 0;

    if (!title.trim() || isNaN(tAmt) || tAmt <= 0) return;

    const newGoal: SavingsGoal = {
      id: generateUUID(),
      title: title.trim(),
      targetAmount: tAmt,
      currentAmount: cAmt,
      targetDate: targetDate || new Date(Date.now() + 180 * 86400000).toISOString().split('T')[0],
      description: description.trim() || undefined,
      emoji: emoji || '🎯',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    onUpdateGoals([...(data.savingsGoals || []), newGoal]);
    setIsModalOpen(false);
    resetForm();
  };

  const resetForm = () => {
    setTitle('');
    setTargetAmount('');
    setCurrentAmount('0');
    setTargetDate('');
    setDescription('');
    setEmoji('✈️');
  };

  const handleContribute = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedGoal) return;
    const amt = parseFloat(contribAmount);
    if (isNaN(amt) || amt <= 0) return;

    const updatedGoals = (data.savingsGoals || []).map((g) => {
      if (g.id === selectedGoal.id) {
        const newTotal = g.currentAmount + amt;
        const newContrib = {
          id: generateUUID(),
          memberId: contribMember,
          amount: amt,
          date: new Date().toISOString().split('T')[0],
          note: contribNote.trim() || undefined,
        };
        return {
          ...g,
          currentAmount: newTotal,
          contributions: [...(g.contributions || []), newContrib],
          updatedAt: new Date().toISOString(),
        };
      }
      return g;
    });

    onUpdateGoals(updatedGoals);
    setIsContributeModalOpen(false);
    setSelectedGoal(null);
    setContribAmount('');
    setContribNote('');
  };

  const handleDeleteGoal = (id: string) => {
    if (window.confirm('Are you sure you want to delete this savings goal?')) {
      onUpdateGoals((data.savingsGoals || []).filter((g) => g.id !== id));
    }
  };

  const emojiList = ['✈️', '🏠', '💍', '🚗', '🛡️', '💻', '🎁', '🌴', '🏖️', '🛍️', '👶', '📚'];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h1 style={{ fontSize: '20px', fontWeight: 700, color: 'var(--text-main)', marginBottom: '4px' }}>
            Shared Savings Goals
          </h1>
          <p style={{ fontSize: '13px', color: 'var(--text-muted)' }}>
            Plan dreams, vacations, and emergency funds together.
          </p>
        </div>
        <button
          onClick={() => setIsModalOpen(true)}
          className="btn-primary"
          style={{ padding: '8px 14px', fontSize: '13px' }}
        >
          <Plus size={16} /> New Goal
        </button>
      </div>

      {/* List of Goals */}
      {!data.savingsGoals || data.savingsGoals.length === 0 ? (
        <div
          className="card"
          style={{ textAlign: 'center', padding: '40px 20px', color: 'var(--text-muted)' }}
        >
          <Target size={36} color="var(--primary)" style={{ marginBottom: '12px' }} />
          <h3 style={{ fontSize: '16px', fontWeight: 600, color: 'var(--text-main)', marginBottom: '4px' }}>
            No savings goals created yet
          </h3>
          <p style={{ fontSize: '13px', marginBottom: '16px' }}>
            Set a goal for your next trip, home project, or rainy day fund!
          </p>
          <button onClick={() => setIsModalOpen(true)} className="btn-secondary" style={{ margin: '0 auto' }}>
            Create First Goal
          </button>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          {data.savingsGoals.map((goal) => {
            const pct = Math.min((goal.currentAmount / goal.targetAmount) * 100, 100);
            const remaining = Math.max(goal.targetAmount - goal.currentAmount, 0);

            return (
              <div key={goal.id} className="card" style={{ marginBottom: 0 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '12px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <span style={{ fontSize: '28px' }}>{goal.emoji}</span>
                    <div>
                      <h3 style={{ fontSize: '16px', fontWeight: 600, color: 'var(--text-main)' }}>
                        {goal.title}
                      </h3>
                      {goal.description && (
                        <p style={{ fontSize: '12px', color: 'var(--text-muted)' }}>{goal.description}</p>
                      )}
                    </div>
                  </div>

                  <button
                    onClick={() => handleDeleteGoal(goal.id)}
                    style={{ color: 'var(--text-muted)', padding: '4px' }}
                  >
                    <Trash2 size={16} />
                  </button>
                </div>

                {/* Progress bar */}
                <div style={{ marginBottom: '10px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px', marginBottom: '4px' }}>
                    <span style={{ fontWeight: 600, color: 'var(--primary)' }}>
                      {formatINR(goal.currentAmount)}
                    </span>
                    <span style={{ color: 'var(--text-muted)' }}>
                      Target: {formatINR(goal.targetAmount)} ({pct.toFixed(0)}%)
                    </span>
                  </div>
                  <div className="progress-bar-container" style={{ height: '10px' }}>
                    <div
                      className="progress-bar-fill"
                      style={{
                        width: `${pct}%`,
                        backgroundColor: pct >= 100 ? 'var(--positive)' : 'var(--primary)',
                      }}
                    />
                  </div>
                </div>

                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    paddingTop: '10px',
                    borderTop: '1px solid var(--border-color)',
                    fontSize: '12px',
                    color: 'var(--text-muted)',
                  }}
                >
                  <span>
                    {remaining > 0 ? `${formatINR(remaining)} needed by ${goal.targetDate}` : '🎉 Goal achieved!'}
                  </span>

                  <button
                    onClick={() => {
                      setSelectedGoal(goal);
                      setIsContributeModalOpen(true);
                    }}
                    className="btn-primary"
                    style={{ padding: '6px 12px', fontSize: '12px', borderRadius: 'var(--border-radius-sm)' }}
                  >
                    + Add Funds
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* New Goal Modal */}
      {isModalOpen && (
        <div className="modal-overlay" onClick={() => setIsModalOpen(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <h2 style={{ fontSize: '18px', fontWeight: 600, marginBottom: '16px' }}>
              Create Shared Savings Goal
            </h2>
            <form onSubmit={handleCreateGoal} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '13px', color: 'var(--text-muted)', marginBottom: '4px' }}>
                  Choose Emoji
                </label>
                <div style={{ display: 'flex', gap: '8px', overflowX: 'auto', paddingBottom: '6px' }}>
                  {emojiList.map((e) => (
                    <button
                      key={e}
                      type="button"
                      onClick={() => setEmoji(e)}
                      style={{
                        fontSize: '22px',
                        padding: '6px 10px',
                        borderRadius: '8px',
                        backgroundColor: emoji === e ? 'var(--primary-light)' : 'var(--bg-main)',
                        border: emoji === e ? '2px solid var(--primary)' : '1px solid var(--border-color)',
                      }}
                    >
                      {e}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '13px', color: 'var(--text-muted)', marginBottom: '4px' }}>
                  Goal Title
                </label>
                <input
                  type="text"
                  placeholder="e.g. Goa Trip, New Couch, Emergency Reserve"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  required
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '13px', color: 'var(--text-muted)', marginBottom: '4px' }}>
                    Target Amount (₹)
                  </label>
                  <input
                    type="number"
                    placeholder="50000"
                    value={targetAmount}
                    onChange={(e) => setTargetAmount(e.target.value)}
                    required
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '13px', color: 'var(--text-muted)', marginBottom: '4px' }}>
                    Current Saved (₹)
                  </label>
                  <input
                    type="number"
                    placeholder="0"
                    value={currentAmount}
                    onChange={(e) => setCurrentAmount(e.target.value)}
                  />
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '13px', color: 'var(--text-muted)', marginBottom: '4px' }}>
                  Target Date
                </label>
                <input
                  type="date"
                  value={targetDate}
                  onChange={(e) => setTargetDate(e.target.value)}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '13px', color: 'var(--text-muted)', marginBottom: '4px' }}>
                  Description (Optional)
                </label>
                <input
                  type="text"
                  placeholder="Why we are saving for this..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                />
              </div>

              <div style={{ display: 'flex', gap: '10px', marginTop: '10px' }}>
                <button
                  type="button"
                  className="btn-secondary"
                  style={{ flex: 1 }}
                  onClick={() => setIsModalOpen(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="btn-primary" style={{ flex: 1 }}>
                  Create Goal
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Contribute Modal */}
      {isContributeModalOpen && selectedGoal && (
        <div className="modal-overlay" onClick={() => setIsContributeModalOpen(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <h2 style={{ fontSize: '18px', fontWeight: 600, marginBottom: '6px' }}>
              Add Funds to {selectedGoal.emoji} {selectedGoal.title}
            </h2>
            <p style={{ fontSize: '13px', color: 'var(--text-muted)', marginBottom: '16px' }}>
              Contribute to your shared goal.
            </p>

            <form onSubmit={handleContribute} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '13px', color: 'var(--text-muted)', marginBottom: '4px' }}>
                  Contribution Amount (₹)
                </label>
                <input
                  type="number"
                  placeholder="5000"
                  value={contribAmount}
                  onChange={(e) => setContribAmount(e.target.value)}
                  autoFocus
                  required
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '13px', color: 'var(--text-muted)', marginBottom: '4px' }}>
                  Contributed By
                </label>
                <div style={{ display: 'flex', gap: '10px' }}>
                  <button
                    type="button"
                    onClick={() => setContribMember('user_1')}
                    style={{
                      flex: 1,
                      padding: '10px',
                      borderRadius: 'var(--border-radius-md)',
                      border: contribMember === 'user_1' ? '2px solid var(--primary)' : '1px solid var(--border-color)',
                      backgroundColor: contribMember === 'user_1' ? 'var(--primary-light)' : '#fff',
                      fontWeight: 600,
                      color: contribMember === 'user_1' ? 'var(--primary)' : 'var(--text-main)',
                    }}
                  >
                    Mohammed
                  </button>
                  <button
                    type="button"
                    onClick={() => setContribMember('user_2')}
                    style={{
                      flex: 1,
                      padding: '10px',
                      borderRadius: 'var(--border-radius-md)',
                      border: contribMember === 'user_2' ? '2px solid var(--primary)' : '1px solid var(--border-color)',
                      backgroundColor: contribMember === 'user_2' ? 'var(--primary-light)' : '#fff',
                      fontWeight: 600,
                      color: contribMember === 'user_2' ? 'var(--primary)' : 'var(--text-main)',
                    }}
                  >
                    Dharshini
                  </button>
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '13px', color: 'var(--text-muted)', marginBottom: '4px' }}>
                  Note (Optional)
                </label>
                <input
                  type="text"
                  placeholder="e.g. Monthly salary transfer"
                  value={contribNote}
                  onChange={(e) => setContribNote(e.target.value)}
                />
              </div>

              <div style={{ display: 'flex', gap: '10px', marginTop: '10px' }}>
                <button
                  type="button"
                  className="btn-secondary"
                  style={{ flex: 1 }}
                  onClick={() => setIsContributeModalOpen(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="btn-primary" style={{ flex: 1 }}>
                  Confirm Deposit
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
