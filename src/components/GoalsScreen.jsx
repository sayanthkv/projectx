import React, { useMemo, useState } from 'react';
import { Plus, Trash2, ArrowUpCircle, ArrowDownCircle, Pencil, RotateCw, Star } from 'lucide-react';
import { useFinance } from '../context/FinanceContext';
import { formatCurrency, formatDateDDMMYYYY } from '../utils/format';
import { getGoalMetrics, sortGoalsByPriority } from '../utils/finance';
import { getGoalIcon } from '../utils/icons';

const PRIORITY_LABELS = {
  top: { label: 'Top Priority', badge: 'bg-indigo-600 text-white' },
  high: { label: 'High', badge: 'bg-indigo-50 text-indigo-700 border border-indigo-200' },
  medium: { label: 'Medium', badge: 'bg-slate-100 text-slate-600' },
  low: { label: 'Low', badge: 'bg-slate-50 text-slate-400' },
};

export default function GoalsScreen() {
  const {
    state,
    balances,
    addSavingsGoal,
    updateSavingsGoal,
    deleteSavingsGoal,
    contributeToGoal,
  } = useFinance();

  const currency = state.profile.currency || 'INR';

  const [showGoalForm, setShowGoalForm] = useState(false);
  const [editingGoalId, setEditingGoalId] = useState(null);
  const [goalForm, setGoalForm] = useState({
    name: '',
    target_amount: '',
    target_date: '',
    priority: 'medium',
  });

  const [transferModal, setTransferModal] = useState(null);
  const [cancelGoalModal, setCancelGoalModal] = useState(null);
  const [flippedGoals, setFlippedGoals] = useState({});
  const [transferAmount, setTransferAmount] = useState('');
  const [transferErr, setTransferErr] = useState('');

  const orderedGoals = useMemo(
    () => sortGoalsByPriority(state.savings_goals),
    [state.savings_goals]
  );

  async function handleSaveGoal(e) {
    e.preventDefault();
    if (!goalForm.name.trim() || Number(goalForm.target_amount) <= 0) return;
    if (editingGoalId) {
      await updateSavingsGoal(editingGoalId, {
        name: goalForm.name.trim(),
        target_amount: Number(goalForm.target_amount),
        target_date: goalForm.target_date || null,
        priority: goalForm.priority,
      });
    } else {
      await addSavingsGoal({
        ...goalForm,
        icon: 'Target',
      });
    }
    setGoalForm({ name: '', target_amount: '', target_date: '', priority: 'medium' });
    setEditingGoalId(null);
    setShowGoalForm(false);
  }

  async function handleTransferSubmit(e) {
    e.preventDefault();
    setTransferErr('');
    try {
      await contributeToGoal(transferModal.goal.id, Number(transferAmount), transferModal.type);
      setTransferModal(null);
      setTransferAmount('');
    } catch (err) {
      setTransferErr(err.message);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Savings Goals</h1>
          <p className="text-xs text-slate-500">
            Total in goals: {formatCurrency(balances.totalSaved, currency)}
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setEditingGoalId(null);
            setGoalForm({ name: '', target_amount: '', target_date: '', priority: 'top' });
            setShowGoalForm((v) => !v);
          }}
          className="px-3.5 py-2 rounded-full bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold flex items-center gap-1 shadow-sm shadow-indigo-600/20"
        >
          <Plus className="w-3.5 h-3.5" /> New Goal
        </button>
      </div>

      {showGoalForm && (
        <form
          onSubmit={handleSaveGoal}
          className="bg-white rounded-3xl p-4 border border-slate-200/80 shadow-xs space-y-3 animate-fade-up"
        >
          <h3 className="text-xs font-bold text-slate-900">
            {editingGoalId ? 'Edit Goal' : 'Create Goal'}
          </h3>
          <input
            type="text"
            required
            value={goalForm.name}
            onChange={(e) => setGoalForm({ ...goalForm, name: e.target.value })}
            placeholder="Goal name (e.g. New Laptop, Trip)"
            className="w-full px-3.5 py-2.5 rounded-xl bg-[#F7F7FA] border border-slate-200 text-xs text-slate-900"
          />
          <div className="grid grid-cols-2 gap-2">
            <input
              type="number"
              min={1}
              required
              value={goalForm.target_amount}
              onChange={(e) => setGoalForm({ ...goalForm, target_amount: e.target.value })}
              placeholder="Target amount"
              className="px-3.5 py-2.5 rounded-xl bg-[#F7F7FA] border border-slate-200 text-xs font-bold tabular-nums text-slate-900"
            />
            <input
              type="date"
              value={goalForm.target_date}
              onChange={(e) => setGoalForm({ ...goalForm, target_date: e.target.value })}
              className="px-3 py-2.5 rounded-xl bg-[#F7F7FA] border border-slate-200 text-xs text-slate-900"
            />
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-500 mb-1.5">
              Priority Order
            </label>
            <div className="grid grid-cols-4 gap-1.5">
              {[
                { id: 'top', label: 'Top' },
                { id: 'high', label: 'High' },
                { id: 'medium', label: 'Medium' },
                { id: 'low', label: 'Low' },
              ].map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setGoalForm({ ...goalForm, priority: p.id })}
                  className={`py-2 rounded-xl text-[11px] font-semibold border transition ${
                    goalForm.priority === p.id
                      ? 'bg-indigo-600 border-indigo-600 text-white'
                      : 'bg-[#F7F7FA] border-slate-200 text-slate-600'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex gap-2">
            <button
              type="submit"
              className="flex-1 py-2.5 rounded-xl bg-indigo-600 text-white text-xs font-semibold"
            >
              {editingGoalId ? 'Save' : 'Create'}
            </button>
            <button
              type="button"
              onClick={() => setShowGoalForm(false)}
              className="px-4 py-2.5 rounded-xl bg-slate-100 text-slate-700 text-xs font-semibold"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {orderedGoals.length === 0 ? (
        <div className="bg-white rounded-3xl p-8 text-center border border-slate-200/80 shadow-xs">
          <p className="text-sm font-semibold text-slate-800">No goals yet</p>
          <p className="text-xs text-slate-400 mt-1">
            Tap + New Goal to set aside money from your main balance.
          </p>
        </div>
      ) : (
        orderedGoals.map((goal, idx) => {
          const Icon = getGoalIcon(goal.icon);
          const metrics = getGoalMetrics(goal, state.savings_contributions);
          const isFlipped = Boolean(flippedGoals[goal.id]);
          const isTopPriority = idx === 0 && goal.priority === 'top';
          const pMeta = PRIORITY_LABELS[goal.priority || 'medium'] || PRIORITY_LABELS.medium;

          return (
            <div key={goal.id} className="perspective-1000">
              <div
                className={`relative transition-transform duration-500 preserve-3d ${
                  isFlipped ? 'rotate-y-180' : ''
                }`}
              >
                {/* Front Face */}
                <div
                  className={`backface-hidden rounded-3xl p-4 space-y-3 border shadow-xs ${
                    isTopPriority
                      ? 'bg-gradient-to-br from-indigo-50/90 via-white to-white border-indigo-300'
                      : 'bg-white border-slate-200/80'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className={`w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 ${
                          isTopPriority
                            ? 'bg-indigo-600 text-white shadow-sm shadow-indigo-600/25'
                            : 'bg-indigo-50 text-indigo-600'
                        }`}
                      >
                        <Icon className="w-5 h-5" />
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="text-[10px] font-bold text-slate-400">#{idx + 1}</span>
                          <h3 className="text-sm font-bold text-slate-900 truncate">{goal.name}</h3>
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold inline-flex items-center gap-0.5 ${pMeta.badge}`}>
                            {goal.priority === 'top' && <Star className="w-2.5 h-2.5 fill-current" />}
                            {pMeta.label}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-500 mt-0.5">
                          {goal.target_date
                            ? `Target: ${formatDateDDMMYYYY(goal.target_date)}`
                            : `${formatCurrency(metrics.remaining, currency)} left`}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => setFlippedGoals((p) => ({ ...p, [goal.id]: true }))}
                      className="px-2.5 py-1 rounded-full bg-white border border-slate-200 text-slate-600 text-[11px] font-semibold flex items-center gap-1 shrink-0"
                    >
                      <RotateCw className="w-3 h-3" /> Menu
                    </button>
                  </div>

                  <div>
                    <div className="flex items-baseline justify-between text-xs mb-1.5">
                      <span className="font-bold tabular-nums text-slate-900">
                        {formatCurrency(goal.current_amount, currency)}{' '}
                        <span className="font-normal text-slate-400">
                          / {formatCurrency(goal.target_amount, currency)}
                        </span>
                      </span>
                      <span className="font-bold text-indigo-600 tabular-nums">
                        {Math.round(metrics.pct)}%
                      </span>
                    </div>
                    <div className="h-2.5 w-full bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${
                          metrics.pct >= 100 ? 'bg-emerald-500' : 'bg-indigo-600'
                        }`}
                        style={{ width: `${metrics.pct}%` }}
                      />
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setTransferErr('');
                      setTransferModal({ goal, type: 'deposit' });
                    }}
                    className="w-full py-2.5 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-semibold flex items-center justify-center gap-1.5 transition"
                  >
                    <ArrowUpCircle className="w-4 h-4" /> Add Money
                  </button>
                </div>

                {/* Back Face (3D Flip Menu) */}
                <div className="backface-hidden rotate-y-180 absolute inset-0 bg-white rounded-3xl p-4 border border-indigo-200 shadow-sm flex flex-col justify-between">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-900 truncate">{goal.name}</span>
                    <button
                      type="button"
                      onClick={() => setFlippedGoals((p) => ({ ...p, [goal.id]: false }))}
                      className="px-2.5 py-1 rounded-full bg-slate-100 text-slate-700 text-[11px] font-semibold flex items-center gap-1"
                    >
                      <RotateCw className="w-3 h-3" /> Back
                    </button>
                  </div>

                  <div className="grid grid-cols-2 gap-2 my-auto">
                    <button
                      type="button"
                      onClick={() => {
                        setFlippedGoals((p) => ({ ...p, [goal.id]: false }));
                        setTransferErr('');
                        setTransferModal({ goal, type: 'deposit' });
                      }}
                      className="py-2.5 rounded-xl bg-indigo-50 text-indigo-700 text-xs font-semibold flex items-center justify-center gap-1"
                    >
                      <ArrowUpCircle className="w-3.5 h-3.5" /> Add Money
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setFlippedGoals((p) => ({ ...p, [goal.id]: false }));
                        setTransferErr('');
                        setTransferModal({ goal, type: 'withdrawal' });
                      }}
                      disabled={Number(goal.current_amount) <= 0}
                      className="py-2.5 rounded-xl bg-[#F7F7FA] border border-slate-200 text-slate-700 text-xs font-semibold flex items-center justify-center gap-1 disabled:opacity-40"
                    >
                      <ArrowDownCircle className="w-3.5 h-3.5" /> Withdraw
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setFlippedGoals((p) => ({ ...p, [goal.id]: false }));
                        setEditingGoalId(goal.id);
                        setGoalForm({
                          name: goal.name,
                          target_amount: String(goal.target_amount),
                          target_date: goal.target_date || '',
                          priority: goal.priority || 'medium',
                        });
                        setShowGoalForm(true);
                      }}
                      className="py-2.5 rounded-xl bg-[#F7F7FA] border border-slate-200 text-slate-800 text-xs font-semibold flex items-center justify-center gap-1"
                    >
                      <Pencil className="w-3.5 h-3.5" /> Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setFlippedGoals((p) => ({ ...p, [goal.id]: false }));
                        setCancelGoalModal(goal);
                      }}
                      className="py-2.5 rounded-xl bg-rose-50 text-rose-600 text-xs font-semibold flex items-center justify-center gap-1"
                    >
                      <Trash2 className="w-3.5 h-3.5" /> Cancel Goal
                    </button>
                  </div>
                </div>
              </div>
            </div>
          );
        })
      )}

      {/* Cancel Goal Modal */}
      {cancelGoalModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/35 backdrop-blur-xs flex items-end sm:items-center justify-center">
          <div className="bg-white w-full max-w-md rounded-t-3xl sm:rounded-3xl p-5 space-y-4 shadow-2xl">
            <h3 className="text-base font-bold text-slate-900">
              Cancel Goal: {cancelGoalModal.name}
            </h3>
            {Number(cancelGoalModal.current_amount) > 0 ? (
              <>
                <p className="text-xs text-slate-600 leading-relaxed">
                  You have{' '}
                  <span className="font-bold text-slate-900">
                    {formatCurrency(cancelGoalModal.current_amount, currency)}
                  </span>{' '}
                  saved in this goal. Return it to your main account?
                </p>
                <div className="space-y-2">
                  <button
                    type="button"
                    onClick={async () => {
                      await deleteSavingsGoal(cancelGoalModal.id, true);
                      setCancelGoalModal(null);
                    }}
                    className="w-full py-3 rounded-xl bg-indigo-600 text-white text-xs font-semibold"
                  >
                    Yes, Return {formatCurrency(cancelGoalModal.current_amount, currency)} to Account
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      await deleteSavingsGoal(cancelGoalModal.id, false);
                      setCancelGoalModal(null);
                    }}
                    className="w-full py-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-600 text-xs font-semibold"
                  >
                    No, Delete Without Returning
                  </button>
                  <button
                    type="button"
                    onClick={() => setCancelGoalModal(null)}
                    className="w-full py-2.5 rounded-xl bg-slate-100 text-slate-700 text-xs font-semibold"
                  >
                    Keep Goal
                  </button>
                </div>
              </>
            ) : (
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={async () => {
                    await deleteSavingsGoal(cancelGoalModal.id, false);
                    setCancelGoalModal(null);
                  }}
                  className="flex-1 py-3 rounded-xl bg-rose-600 text-white text-xs font-semibold"
                >
                  Delete Goal
                </button>
                <button
                  type="button"
                  onClick={() => setCancelGoalModal(null)}
                  className="px-4 py-3 rounded-xl bg-slate-100 text-slate-700 text-xs font-semibold"
                >
                  Keep
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Goal Deposit / Withdrawal Modal */}
      {transferModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/35 backdrop-blur-xs flex items-end sm:items-center justify-center">
          <form
            onSubmit={handleTransferSubmit}
            className="bg-white w-full max-w-md rounded-t-3xl sm:rounded-3xl p-5 space-y-4 shadow-2xl"
          >
            <h3 className="text-base font-bold text-slate-900">
              {transferModal.type === 'deposit'
                ? `Add to ${transferModal.goal.name}`
                : `Withdraw from ${transferModal.goal.name}`}
            </h3>
            <p className="text-xs text-slate-500">
              {transferModal.type === 'deposit'
                ? 'Deducted from your Available Balance.'
                : 'Returned to your Available Balance.'}
            </p>
            <input
              type="number"
              min={1}
              step="0.01"
              required
              autoFocus
              value={transferAmount}
              onChange={(e) => setTransferAmount(e.target.value)}
              placeholder="Amount"
              className="w-full px-4 py-3 rounded-2xl bg-[#F7F7FA] border border-slate-200 text-xl font-bold tabular-nums text-slate-900"
            />
            {transferErr && <p className="text-xs text-rose-600 font-medium">{transferErr}</p>}
            <div className="flex gap-2">
              <button
                type="submit"
                className="flex-1 py-3 rounded-xl bg-indigo-600 text-white text-xs font-semibold"
              >
                Confirm
              </button>
              <button
                type="button"
                onClick={() => setTransferModal(null)}
                className="px-4 py-3 rounded-xl bg-slate-100 text-slate-700 text-xs font-semibold"
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
