import React, { useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Plus,
  Trash2,
  ArrowUpCircle,
  ArrowDownCircle,
  Pencil,
  RotateCw,
  Star,
  X,
  Loader2,
  AlertCircle,
} from 'lucide-react';
import { useFinance } from '../context/FinanceContext';
import { CURRENCY_CONFIG, formatCurrency, formatDateDDMMYYYY } from '../utils/format';
import { getGoalMetrics, sortGoalsByPriority } from '../utils/finance';
import { getGoalIcon } from '../utils/icons';
import { useModalBackHandler } from '../utils/backNavigation';

const PRIORITY_LABELS = {
  top: { label: 'Top Priority', badge: 'bg-zinc-950 text-white' },
  high: { label: 'High', badge: 'bg-sky-50 text-sky-700 border border-sky-200' },
  medium: { label: 'Medium', badge: 'bg-zinc-100 text-zinc-600' },
  low: { label: 'Low', badge: 'bg-zinc-50 text-zinc-400' },
};

const QUICK_TRANSFER_AMOUNTS = [100, 500, 1000, 2000];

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
  const currencySymbol = CURRENCY_CONFIG[currency]?.symbol || '₹';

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
  const [transferSubmitting, setTransferSubmitting] = useState(false);
  const [deletingGoal, setDeletingGoal] = useState(false);

  function openTransferModal(goal, type) {
    setTransferAmount('');
    setTransferErr('');
    setTransferSubmitting(false);
    setTransferModal({ goal, type });
  }

  function closeTransferModal() {
    if (transferSubmitting) return;
    setTransferModal(null);
    setTransferAmount('');
    setTransferErr('');
  }

  useModalBackHandler(Boolean(transferModal), closeTransferModal);
  useModalBackHandler(Boolean(cancelGoalModal), () => {
    if (!deletingGoal) setCancelGoalModal(null);
  });
  useModalBackHandler(showGoalForm, () => {
    setShowGoalForm(false);
    setEditingGoalId(null);
  });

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
    if (transferSubmitting || !transferModal) return;
    setTransferErr('');

    const parsed = Number(transferAmount);
    if (!transferAmount || Number.isNaN(parsed) || parsed <= 0) {
      setTransferErr('Please enter a valid positive amount.');
      return;
    }

    if (
      transferModal.type === 'deposit' &&
      modalGoalTarget > 0 &&
      parsed - modalGoalRemaining > 0.001
    ) {
      setTransferErr(
        modalGoalRemaining <= 0
          ? 'This goal has already reached its target limit.'
          : `Cannot exceed goal limit. Remaining needed: ${formatCurrency(modalGoalRemaining, currency)}.`
      );
      return;
    }

    setTransferSubmitting(true);
    try {
      await contributeToGoal(transferModal.goal.id, parsed, transferModal.type);
      setTransferModal(null);
      setTransferAmount('');
    } catch (err) {
      setTransferErr(err.message || 'Could not update goal balance.');
    } finally {
      setTransferSubmitting(false);
    }
  }

  const modalGoalCurrent = transferModal ? Number(transferModal.goal.current_amount) || 0 : 0;
  const modalGoalTarget = transferModal ? Number(transferModal.goal.target_amount) || 0 : 0;
  const modalGoalRemaining = Math.max(
    0,
    Math.round((modalGoalTarget - modalGoalCurrent + Number.EPSILON) * 100) / 100
  );
  const parsedTransferNum = Number(transferAmount) || 0;
  const previewAmount =
    transferModal?.type === 'deposit'
      ? Math.min(modalGoalTarget || Infinity, modalGoalCurrent + Math.max(0, parsedTransferNum))
      : Math.max(0, modalGoalCurrent - Math.max(0, parsedTransferNum));
  const previewPct =
    modalGoalTarget > 0 ? Math.min(100, Math.round((previewAmount / modalGoalTarget) * 100)) : 0;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-zinc-900">Savings Goals</h1>
          <p className="text-xs text-zinc-500">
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
          className="px-3.5 py-2 rounded-full bg-zinc-950 hover:bg-zinc-800 text-white text-xs font-semibold flex items-center gap-1 shadow-sm shadow-zinc-950/20"
        >
          <Plus className="w-3.5 h-3.5" /> New Goal
        </button>
      </div>

      {showGoalForm && (
        <form
          onSubmit={handleSaveGoal}
          className="bg-white rounded-3xl p-4 border border-zinc-200/80 shadow-xs space-y-3 animate-fade-up"
        >
          <h3 className="text-xs font-bold text-zinc-900">
            {editingGoalId ? 'Edit Goal' : 'Create Goal'}
          </h3>
          <input
            type="text"
            required
            value={goalForm.name}
            onChange={(e) => setGoalForm({ ...goalForm, name: e.target.value })}
            placeholder="Goal name (e.g. New Laptop, Trip)"
            className="w-full px-3.5 py-2.5 rounded-xl bg-[#F5F5F7] border border-zinc-200 text-xs text-zinc-900"
          />
          <div className="grid grid-cols-2 gap-2">
            <input
              type="number"
              min={1}
              required
              value={goalForm.target_amount}
              onChange={(e) => setGoalForm({ ...goalForm, target_amount: e.target.value })}
              placeholder="Target amount"
              className="px-3.5 py-2.5 rounded-xl bg-[#F5F5F7] border border-zinc-200 text-xs font-bold tabular-nums text-zinc-900"
            />
            <input
              type="date"
              value={goalForm.target_date}
              onChange={(e) => setGoalForm({ ...goalForm, target_date: e.target.value })}
              className="px-3 py-2.5 rounded-xl bg-[#F5F5F7] border border-zinc-200 text-xs text-zinc-900"
            />
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-zinc-500 mb-1.5">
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
                      ? 'bg-zinc-950 border-zinc-950 text-white'
                      : 'bg-[#F5F5F7] border-zinc-200 text-zinc-600'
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
              className="flex-1 py-2.5 rounded-xl bg-zinc-950 text-white text-xs font-semibold"
            >
              {editingGoalId ? 'Save' : 'Create'}
            </button>
            <button
              type="button"
              onClick={() => setShowGoalForm(false)}
              className="px-4 py-2.5 rounded-xl bg-zinc-100 text-zinc-700 text-xs font-semibold"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {orderedGoals.length === 0 ? (
        <div className="bg-white rounded-3xl p-8 text-center border border-zinc-200/80 shadow-xs">
          <p className="text-sm font-semibold text-zinc-800">No goals yet</p>
          <p className="text-xs text-zinc-400 mt-1">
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
                  className={`backface-hidden min-h-[176px] rounded-3xl p-4 space-y-3 border shadow-xs flex flex-col justify-between ${
                    isFlipped ? 'pointer-events-none' : ''
                  } ${
                    isTopPriority
                      ? 'bg-gradient-to-br from-zinc-100/80 via-white to-white border-zinc-900/30'
                      : 'bg-white border-zinc-200/80'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className={`w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 ${
                          isTopPriority
                            ? 'bg-zinc-950 text-white shadow-sm shadow-zinc-950/25'
                            : 'bg-zinc-100 text-zinc-900'
                        }`}
                      >
                        <Icon className="w-5 h-5" />
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="text-[10px] font-bold text-zinc-400">#{idx + 1}</span>
                          <h3 className="text-sm font-bold text-zinc-900 truncate">{goal.name}</h3>
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold inline-flex items-center gap-0.5 ${pMeta.badge}`}>
                            {goal.priority === 'top' && <Star className="w-2.5 h-2.5 fill-current" />}
                            {pMeta.label}
                          </span>
                        </div>
                        <p className="text-[11px] text-zinc-500 mt-0.5">
                          {goal.target_date
                            ? `Target: ${formatDateDDMMYYYY(goal.target_date)}`
                            : `${formatCurrency(metrics.remaining, currency)} left`}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => setFlippedGoals((p) => ({ ...p, [goal.id]: true }))}
                      className="px-2.5 py-1 rounded-full bg-white border border-zinc-200 text-zinc-600 text-[11px] font-semibold flex items-center gap-1 shrink-0"
                    >
                      <RotateCw className="w-3 h-3" /> Menu
                    </button>
                  </div>

                  <div>
                    <div className="flex items-baseline justify-between text-xs mb-1.5">
                      <span className="font-bold tabular-nums text-zinc-900">
                        {formatCurrency(goal.current_amount, currency)}{' '}
                        <span className="font-normal text-zinc-400">
                          / {formatCurrency(goal.target_amount, currency)}
                        </span>
                      </span>
                      <span className="font-bold text-zinc-900 tabular-nums">
                        {Math.round(metrics.pct)}%
                      </span>
                    </div>
                    <div className="h-2.5 w-full bg-zinc-100 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${
                          metrics.pct >= 100 ? 'bg-emerald-600' : 'bg-sky-600'
                        }`}
                        style={{ width: `${metrics.pct}%` }}
                      />
                    </div>
                  </div>

                  {metrics.remaining <= 0 ? (
                    <div className="w-full py-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-semibold text-center">
                      Goal Reached (100% Limit)
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => openTransferModal(goal, 'deposit')}
                      className="w-full py-2.5 rounded-xl bg-zinc-100 hover:bg-zinc-200/70 text-zinc-900 text-xs font-semibold flex items-center justify-center gap-1.5 transition"
                    >
                      <ArrowUpCircle className="w-4 h-4" /> Add Money
                    </button>
                  )}
                </div>

                {/* Back Face (3D Flip Menu) */}
                <div
                  className={`backface-hidden rotate-y-180 absolute inset-0 min-h-[176px] bg-white rounded-3xl p-4 border border-zinc-200 shadow-sm flex flex-col justify-between ${
                    !isFlipped ? 'pointer-events-none' : ''
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-zinc-900 truncate">{goal.name}</span>
                    <button
                      type="button"
                      onClick={() => setFlippedGoals((p) => ({ ...p, [goal.id]: false }))}
                      className="px-2.5 py-1 rounded-full bg-zinc-100 text-zinc-700 text-[11px] font-semibold flex items-center gap-1"
                    >
                      <RotateCw className="w-3 h-3" /> Back
                    </button>
                  </div>

                  <div className="grid grid-cols-2 gap-2 my-auto">
                    <button
                      type="button"
                      disabled={metrics.remaining <= 0}
                      onClick={() => {
                        setFlippedGoals((p) => ({ ...p, [goal.id]: false }));
                        openTransferModal(goal, 'deposit');
                      }}
                      className="py-2.5 rounded-xl bg-zinc-100 text-zinc-900 text-xs font-semibold flex items-center justify-center gap-1 disabled:opacity-40"
                    >
                      <ArrowUpCircle className="w-3.5 h-3.5" /> Add Money
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setFlippedGoals((p) => ({ ...p, [goal.id]: false }));
                        openTransferModal(goal, 'withdrawal');
                      }}
                      disabled={Number(goal.current_amount) <= 0}
                      className="py-2.5 rounded-xl bg-[#F5F5F7] border border-zinc-200 text-zinc-700 text-xs font-semibold flex items-center justify-center gap-1 disabled:opacity-40"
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
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                      className="py-2.5 rounded-xl bg-[#F5F5F7] border border-zinc-200 text-zinc-800 text-xs font-semibold flex items-center justify-center gap-1"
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
      {cancelGoalModal &&
        createPortal(
          <div
            onClick={(e) => {
              if (e.target === e.currentTarget && !deletingGoal) setCancelGoalModal(null);
            }}
            className="fixed inset-0 z-50 bg-zinc-900/35 backdrop-blur-xs flex items-end sm:items-center justify-center"
          >
            <div className="bg-white w-full max-w-md rounded-t-3xl sm:rounded-3xl p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] space-y-4 shadow-2xl animate-fade-up">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-bold text-zinc-900">
                  Cancel Goal: {cancelGoalModal.name}
                </h3>
                <button
                  type="button"
                  disabled={deletingGoal}
                  onClick={() => setCancelGoalModal(null)}
                  className="w-8 h-8 rounded-full bg-zinc-100 flex items-center justify-center text-zinc-500 hover:bg-zinc-200"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              {Number(cancelGoalModal.current_amount) > 0 ? (
                <>
                  <p className="text-xs text-zinc-600 leading-relaxed">
                    You have{' '}
                    <span className="font-bold text-zinc-900">
                      {formatCurrency(cancelGoalModal.current_amount, currency)}
                    </span>{' '}
                    saved in this goal. Return it to your main account?
                  </p>
                  <div className="space-y-2">
                    <button
                      type="button"
                      disabled={deletingGoal}
                      onClick={async () => {
                        setDeletingGoal(true);
                        try {
                          await deleteSavingsGoal(cancelGoalModal.id, true);
                          setCancelGoalModal(null);
                        } finally {
                          setDeletingGoal(false);
                        }
                      }}
                      className="w-full py-3 rounded-xl bg-zinc-950 text-white text-xs font-semibold disabled:opacity-60"
                    >
                      Yes, Return {formatCurrency(cancelGoalModal.current_amount, currency)} to Account
                    </button>
                    <button
                      type="button"
                      disabled={deletingGoal}
                      onClick={async () => {
                        setDeletingGoal(true);
                        try {
                          await deleteSavingsGoal(cancelGoalModal.id, false);
                          setCancelGoalModal(null);
                        } finally {
                          setDeletingGoal(false);
                        }
                      }}
                      className="w-full py-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-600 text-xs font-semibold disabled:opacity-60"
                    >
                      No, Delete Without Returning
                    </button>
                    <button
                      type="button"
                      disabled={deletingGoal}
                      onClick={() => setCancelGoalModal(null)}
                      className="w-full py-2.5 rounded-xl bg-zinc-100 text-zinc-700 text-xs font-semibold"
                    >
                      Keep Goal
                    </button>
                  </div>
                </>
              ) : (
                <div className="flex gap-2">
                  <button
                    type="button"
                    disabled={deletingGoal}
                    onClick={async () => {
                      setDeletingGoal(true);
                      try {
                        await deleteSavingsGoal(cancelGoalModal.id, false);
                        setCancelGoalModal(null);
                      } finally {
                        setDeletingGoal(false);
                      }
                    }}
                    className="flex-1 py-3 rounded-xl bg-rose-600 text-white text-xs font-semibold disabled:opacity-60"
                  >
                    Delete Goal
                  </button>
                  <button
                    type="button"
                    disabled={deletingGoal}
                    onClick={() => setCancelGoalModal(null)}
                    className="px-4 py-3 rounded-xl bg-zinc-100 text-zinc-700 text-xs font-semibold"
                  >
                    Keep
                  </button>
                </div>
              )}
            </div>
          </div>,
          document.body
        )}

      {/* Goal Deposit / Withdrawal Modal */}
      {transferModal &&
        createPortal(
          <div
            onClick={(e) => {
              if (e.target === e.currentTarget) closeTransferModal();
            }}
            className="fixed inset-0 z-50 bg-zinc-900/35 backdrop-blur-xs flex items-end sm:items-center justify-center"
          >
            <form
              onSubmit={handleTransferSubmit}
              className="bg-white w-full max-w-md rounded-t-3xl sm:rounded-3xl p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] space-y-4 shadow-2xl animate-fade-up"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="text-base font-bold text-zinc-900">
                    {transferModal.type === 'deposit'
                      ? `Add to ${transferModal.goal.name}`
                      : `Withdraw from ${transferModal.goal.name}`}
                  </h3>
                  <p className="text-xs text-zinc-500 mt-0.5">
                    {transferModal.type === 'deposit'
                      ? `Remaining to limit: ${formatCurrency(modalGoalRemaining, currency)} • Balance: ${formatCurrency(balances.availableBalance, currency)}`
                      : `Returned to Available Balance (Saved: ${formatCurrency(modalGoalCurrent, currency)})`}
                  </p>
                </div>
                <button
                  type="button"
                  disabled={transferSubmitting}
                  onClick={closeTransferModal}
                  className="w-8 h-8 rounded-full bg-zinc-100 flex items-center justify-center text-zinc-500 hover:bg-zinc-200 shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="p-3.5 rounded-2xl bg-[#F5F5F7] border border-zinc-200 space-y-2.5">
                <div className="flex items-center gap-2">
                  <span className="text-2xl font-bold text-zinc-400">{currencySymbol}</span>
                  <input
                    type="number"
                    inputMode="decimal"
                    min="0.01"
                    max={
                      transferModal.type === 'deposit' && modalGoalTarget > 0
                        ? modalGoalRemaining
                        : transferModal.type === 'withdrawal'
                          ? modalGoalCurrent
                          : undefined
                    }
                    step="0.01"
                    required
                    autoFocus
                    value={transferAmount}
                    onChange={(e) => {
                      setTransferAmount(e.target.value);
                      if (transferErr) setTransferErr('');
                    }}
                    placeholder="0"
                    className="w-full bg-transparent text-3xl font-extrabold tabular-nums text-zinc-900 focus:outline-none"
                  />
                </div>

                <div className="flex gap-1.5 overflow-x-auto no-scrollbar pt-0.5">
                  {QUICK_TRANSFER_AMOUNTS.map((val) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => {
                        const rawNext = (Number(transferAmount) || 0) + val;
                        const cap =
                          transferModal.type === 'deposit' && modalGoalTarget > 0
                            ? modalGoalRemaining
                            : transferModal.type === 'withdrawal'
                              ? modalGoalCurrent
                              : Infinity;
                        const next = Math.min(rawNext, cap);
                        setTransferAmount(next > 0 ? String(next) : '');
                        if (transferErr) setTransferErr('');
                      }}
                      className="px-2.5 py-1 rounded-full bg-white border border-zinc-200 text-[11px] font-semibold text-zinc-600 hover:border-zinc-400 hover:text-zinc-900 shrink-0 transition"
                    >
                      +{currencySymbol}{val}
                    </button>
                  ))}
                  {transferModal.type === 'deposit' && modalGoalRemaining > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        setTransferAmount(String(modalGoalRemaining));
                        if (transferErr) setTransferErr('');
                      }}
                      className="px-2.5 py-1 rounded-full bg-sky-50 border border-sky-200 text-[11px] font-semibold text-sky-700 shrink-0 transition"
                    >
                      Fill {formatCurrency(modalGoalRemaining, currency)}
                    </button>
                  )}
                  {transferModal.type === 'withdrawal' && modalGoalCurrent > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        setTransferAmount(String(modalGoalCurrent));
                        if (transferErr) setTransferErr('');
                      }}
                      className="px-2.5 py-1 rounded-full bg-zinc-200 text-[11px] font-semibold text-zinc-800 shrink-0 transition"
                    >
                      Max {formatCurrency(modalGoalCurrent, currency)}
                    </button>
                  )}
                </div>
              </div>

              {modalGoalTarget > 0 && (
                <div className="space-y-1">
                  <div className="flex items-center justify-between text-[11px] text-zinc-500">
                    <span>
                      After update:{' '}
                      <span className="font-bold text-zinc-900 tabular-nums">
                        {formatCurrency(previewAmount, currency)}
                      </span>{' '}
                      / {formatCurrency(modalGoalTarget, currency)}
                    </span>
                    <span className="font-bold text-zinc-900 tabular-nums">{previewPct}%</span>
                  </div>
                  <div className="h-2 w-full bg-zinc-100 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${
                        previewPct >= 100 ? 'bg-emerald-600' : 'bg-sky-600'
                      }`}
                      style={{ width: `${previewPct}%` }}
                    />
                  </div>
                </div>
              )}

              {transferErr && (
                <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-600 font-medium flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{transferErr}</span>
                </div>
              )}

              <div className="flex gap-2">
                <button
                  type="submit"
                  disabled={transferSubmitting}
                  className="flex-1 py-3 rounded-xl bg-zinc-950 hover:bg-zinc-800 text-white text-xs font-semibold flex items-center justify-center gap-1.5 disabled:opacity-60"
                >
                  {transferSubmitting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" /> Saving...
                    </>
                  ) : transferModal.type === 'deposit' ? (
                    'Add to Goal'
                  ) : (
                    'Withdraw'
                  )}
                </button>
                <button
                  type="button"
                  disabled={transferSubmitting}
                  onClick={closeTransferModal}
                  className="px-4 py-3 rounded-xl bg-zinc-100 text-zinc-700 text-xs font-semibold"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>,
          document.body
        )}
    </div>
  );
}
