import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { X, Plus, Check, Loader2, Users, AlertCircle } from 'lucide-react';
import { useFinance } from '../context/FinanceContext';
import { DEFAULT_INCOME_CATEGORIES } from '../utils/finance';
import { CURRENCY_CONFIG, addDaysISO, formatCurrency, toISODate } from '../utils/format';
import { getCategoryIcon } from '../utils/icons';
import { useModalBackHandler } from '../utils/backNavigation';

const QUICK_AMOUNTS = [50, 100, 200, 500, 1000];

export default function TransactionModal({ isOpen, onClose, initialType = 'expense', editTx = null }) {
  const {
    state,
    allExpenseCategories,
    addTransaction,
    updateTransaction,
    addCustomCategory,
    contributeToGoal,
    addLentRecord,
  } = useFinance();

  const todayISO = toISODate(new Date());
  const yesterdayISO = addDaysISO(todayISO, -1);
  const currency = state.profile.currency || 'INR';
  const currencySymbol = CURRENCY_CONFIG[currency]?.symbol || '₹';

  const [type, setType] = useState(initialType);
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState('Food');
  const [description, setDescription] = useState('');
  const [date, setDate] = useState(todayISO);
  const [notes, setNotes] = useState('');
  const [goalId, setGoalId] = useState('');
  const [newCat, setNewCat] = useState('');
  const [showNewCat, setShowNewCat] = useState(false);
  const [showNotes, setShowNotes] = useState(false);

  const [isSplitOrLent, setIsSplitOrLent] = useState(false);
  const [friendName, setFriendName] = useState('');
  const [owedAmount, setOwedAmount] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useModalBackHandler(isOpen, () => {
    if (!submitting) onClose();
  });

  useEffect(() => {
    if (!isOpen) return;
    setError('');
    setShowNewCat(false);
    setIsSplitOrLent(false);
    setFriendName('');
    setOwedAmount('');
    if (editTx) {
      setType(editTx.type);
      setAmount(String(editTx.amount));
      setCategory(editTx.category);
      setDescription(editTx.description);
      setDate(editTx.date?.slice(0, 10) || todayISO);
      setNotes(editTx.notes || '');
      setShowNotes(Boolean(editTx.notes));
      setGoalId(editTx.goal_id || '');
    } else {
      setType(initialType);
      setAmount('');
      setCategory(
        initialType === 'income'
          ? 'Salary'
          : initialType === 'savings_transfer'
            ? 'Savings'
            : allExpenseCategories[0] || 'Food'
      );
      setDescription('');
      setDate(todayISO);
      setNotes('');
      setShowNotes(false);
      const firstIncomplete = state.savings_goals.find(
        (g) => (Number(g.target_amount) || 0) - (Number(g.current_amount) || 0) > 0
      );
      setGoalId(firstIncomplete?.id || state.savings_goals[0]?.id || '');
    }
  }, [isOpen, editTx, initialType]);

  if (!isOpen) return null;

  const categories =
    type === 'income' ? DEFAULT_INCOME_CATEGORIES : allExpenseCategories;

  const selectedGoal =
    type === 'savings_transfer' && !editTx
      ? state.savings_goals.find((g) => g.id === goalId) || null
      : null;
  const selectedGoalRemaining = selectedGoal
    ? Math.max(
        0,
        Math.round(
          ((Number(selectedGoal.target_amount) || 0) -
            (Number(selectedGoal.current_amount) || 0) +
            Number.EPSILON) *
            100
        ) / 100
      )
    : 0;

  function addQuickAmount(val) {
    const current = Number(amount) || 0;
    let next = current + val;
    if (type === 'savings_transfer' && !editTx && selectedGoal && Number(selectedGoal.target_amount) > 0) {
      next = Math.min(next, selectedGoalRemaining);
    }
    setAmount(next > 0 ? String(next) : '');
    if (isSplitOrLent && !owedAmount) {
      setOwedAmount(String(next));
    }
  }

  async function handleAddCustomCat() {
    if (!newCat.trim()) return;
    await addCustomCategory(newCat.trim());
    setCategory(newCat.trim());
    setNewCat('');
    setShowNewCat(false);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (submitting) return;
    setError('');

    const numAmount = Number(amount);
    if (Number.isNaN(numAmount) || numAmount === 0) {
      setError('Please enter an amount (negative values allowed).');
      return;
    }

    setSubmitting(true);
    try {
      if (type === 'savings_transfer' && !editTx) {
        if (!goalId) throw new Error('Please create a savings goal first.');
        await contributeToGoal(goalId, numAmount, 'deposit', notes || description);
      } else if (editTx) {
        await updateTransaction(editTx.id, {
          amount: numAmount,
          type,
          category: type === 'savings_transfer' ? 'Savings' : category,
          description: description.trim() || category,
          date,
          notes,
        });
      } else if (type === 'expense' && isSplitOrLent) {
        const friendShare = Math.min(Math.abs(numAmount), Math.max(0, Number(owedAmount) || Math.abs(numAmount)));
        const myShare = numAmount - friendShare;

        if (myShare !== 0) {
          await addTransaction({
            amount: myShare,
            type: 'expense',
            category,
            description: description.trim() || `${category} (my share)`,
            date,
            notes,
          });
        }
        if (friendShare > 0) {
          await addLentRecord({
            person_name: friendName.trim() || 'Friend',
            amount: friendShare,
            description: description.trim() || category,
            date,
          });
        }
      } else {
        await addTransaction({
          amount: numAmount,
          type,
          category,
          description: description.trim() || category,
          date,
          notes,
        });
      }
      onClose();
    } catch (err) {
      setError(err.message || 'Could not save transaction.');
    } finally {
      setSubmitting(false);
    }
  }

  const submitBtnColor =
    type === 'income'
      ? 'bg-emerald-600 hover:bg-emerald-700 shadow-emerald-600/20'
      : type === 'savings_transfer'
        ? 'bg-sky-600 hover:bg-sky-700 shadow-sky-600/20'
        : 'bg-rose-600 hover:bg-rose-700 shadow-rose-600/20';

  return createPortal(
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget && !submitting) onClose();
      }}
      className="fixed inset-0 z-50 bg-zinc-900/35 backdrop-blur-xs flex items-end sm:items-center justify-center"
    >
      <div className="bg-white w-full max-w-md rounded-t-3xl sm:rounded-3xl p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] max-h-[92vh] overflow-y-auto shadow-2xl animate-fade-up">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-bold text-zinc-900">
            {editTx ? 'Edit Entry' : 'Quick Add'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-zinc-100 flex items-center justify-center text-zinc-500 hover:bg-zinc-200 transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {!editTx && (
          <div className="grid grid-cols-3 gap-1.5 p-1 bg-zinc-100 rounded-2xl mb-4">
            {[
              { id: 'expense', label: 'Expense', active: 'bg-rose-600 text-white shadow-xs' },
              { id: 'income', label: 'Income', active: 'bg-emerald-600 text-white shadow-xs' },
              { id: 'savings_transfer', label: 'To Goal', active: 'bg-sky-600 text-white shadow-xs' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setType(tab.id);
                  if (tab.id !== 'expense') setIsSplitOrLent(false);
                  if (tab.id === 'income') setCategory('Salary');
                  else if (tab.id === 'expense') setCategory(allExpenseCategories[0] || 'Food');
                }}
                className={`py-2 text-xs font-semibold rounded-xl transition ${
                  type === tab.id ? tab.active : 'text-zinc-600 hover:text-zinc-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Amount Box */}
          <div className="p-4 rounded-2xl bg-[#F5F5F7] border border-zinc-200 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold text-zinc-500 uppercase tracking-wider">
                Amount
              </span>
              {amount && (
                <button
                  type="button"
                  onClick={() => setAmount('')}
                  className="text-[11px] font-semibold text-zinc-900 hover:underline"
                >
                  Clear
                </button>
              )}
            </div>
            <div className="flex items-center gap-2">
              <span className="text-2xl font-bold text-zinc-400">{currencySymbol}</span>
              <input
                type="number"
                step="0.01"
                required
                autoFocus
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="0"
                className="w-full bg-transparent text-3xl font-extrabold tabular-nums text-zinc-900 focus:outline-none"
              />
            </div>

            <div className="flex gap-1.5 overflow-x-auto no-scrollbar pt-1">
              {QUICK_AMOUNTS.map((val) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => addQuickAmount(val)}
                  className="px-2.5 py-1 rounded-full bg-white border border-zinc-200 text-[11px] font-semibold text-zinc-600 hover:border-zinc-400 hover:text-zinc-900 shrink-0 transition"
                >
                  +{currencySymbol}{val}
                </button>
              ))}
            </div>
          </div>

          {/* Friend Owes Me / Split Toggle */}
          {type === 'expense' && !editTx && (
            <div className="rounded-2xl border border-zinc-200 bg-[#F5F5F7] p-3 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-zinc-700 flex items-center gap-1.5">
                  <Users className="w-3.5 h-3.5 text-zinc-900" />
                  Friend owes me / Split bill
                </span>
                <button
                  type="button"
                  onClick={() => {
                    const next = !isSplitOrLent;
                    setIsSplitOrLent(next);
                    if (next && amount) setOwedAmount(amount);
                  }}
                  className={`w-10 h-5.5 rounded-full transition p-0.5 ${
                    isSplitOrLent ? 'bg-zinc-950' : 'bg-zinc-300'
                  }`}
                >
                  <div
                    className={`w-4.5 h-4.5 rounded-full bg-white shadow-xs transition-transform ${
                      isSplitOrLent ? 'translate-x-4.5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>

              {isSplitOrLent && (
                <div className="space-y-2 pt-1 animate-fade-up">
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      value={friendName}
                      onChange={(e) => setFriendName(e.target.value)}
                      placeholder="Friend's name"
                      className="px-3 py-2 rounded-xl bg-white border border-zinc-200 text-xs text-zinc-900 focus:outline-none"
                    />
                    <input
                      type="number"
                      min="1"
                      step="0.01"
                      value={owedAmount}
                      onChange={(e) => setOwedAmount(e.target.value)}
                      placeholder="Amount owed"
                      className="px-3 py-2 rounded-xl bg-white border border-zinc-200 text-xs font-bold tabular-nums text-zinc-900 focus:outline-none"
                    />
                  </div>
                  <div className="flex gap-1.5">
                    <button
                      type="button"
                      onClick={() => setOwedAmount(amount || '')}
                      className="px-2.5 py-1 rounded-lg bg-white border border-zinc-200 text-[11px] font-semibold text-zinc-600 hover:border-zinc-500"
                    >
                      100% Lent
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const half = ((Number(amount) || 0) / 2).toFixed(2).replace(/\.00$/, '');
                        setOwedAmount(half);
                      }}
                      className="px-2.5 py-1 rounded-lg bg-white border border-zinc-200 text-[11px] font-semibold text-zinc-600 hover:border-zinc-500"
                    >
                      50% Split
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Goal Selector OR Category Grid */}
          {type === 'savings_transfer' && !editTx ? (
            <div>
              <label className="block text-xs font-semibold text-zinc-600 mb-1.5">
                Choose Savings Goal
              </label>
              {state.savings_goals.length === 0 ? (
                <p className="text-xs text-amber-700 bg-amber-50 p-3 rounded-xl border border-amber-200">
                  No goals yet. Create one in the Goals tab first!
                </p>
              ) : (
                <div className="space-y-1.5">
                  <select
                    value={goalId}
                    onChange={(e) => setGoalId(e.target.value)}
                    className="w-full px-3.5 py-3 rounded-xl bg-[#F5F5F7] border border-zinc-200 text-sm font-semibold text-zinc-800 focus:outline-none"
                  >
                    {state.savings_goals.map((g) => (
                      <option key={g.id} value={g.id}>
                        {g.name}
                      </option>
                    ))}
                  </select>
                  {selectedGoal && Number(selectedGoal.target_amount) > 0 && (
                    <p
                      className={`text-[11px] font-semibold ${
                        selectedGoalRemaining <= 0 ? 'text-emerald-600' : 'text-zinc-500'
                      }`}
                    >
                      {selectedGoalRemaining <= 0
                        ? 'This goal has reached its 100% target limit.'
                        : `Remaining needed to limit: ${formatCurrency(selectedGoalRemaining, state.profile.currency || 'INR')}`}
                    </p>
                  )}
                </div>
              )}
            </div>
          ) : (
            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="text-xs font-semibold text-zinc-600">Category</label>
                {type === 'expense' && (
                  <button
                    type="button"
                    onClick={() => setShowNewCat((v) => !v)}
                    className="text-xs font-semibold text-zinc-900 flex items-center gap-1"
                  >
                    <Plus className="w-3.5 h-3.5" /> Add Custom
                  </button>
                )}
              </div>

              {showNewCat && (
                <div className="flex gap-2 mb-2.5">
                  <input
                    type="text"
                    value={newCat}
                    onChange={(e) => setNewCat(e.target.value)}
                    placeholder="Category name"
                    className="flex-1 px-3 py-2 rounded-xl bg-[#F5F5F7] border border-zinc-200 text-xs text-zinc-900 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={handleAddCustomCat}
                    className="px-3 py-2 rounded-xl bg-zinc-950 text-white text-xs font-semibold"
                  >
                    <Check className="w-4 h-4" />
                  </button>
                </div>
              )}

              <div className="grid grid-cols-4 gap-1.5 max-h-36 overflow-y-auto pr-0.5">
                {categories.map((cat) => {
                  const Icon = getCategoryIcon(cat);
                  const active = category === cat;
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setCategory(cat)}
                      className={`p-2 rounded-2xl border flex flex-col items-center gap-1 transition ${
                        active
                          ? 'bg-zinc-100 border-zinc-950 text-zinc-900'
                          : 'bg-[#F5F5F7] border-zinc-200/70 text-zinc-600 hover:bg-zinc-100'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                      <span className="text-[10px] font-semibold truncate w-full text-center">
                        {cat}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Description + Date */}
          <div className="space-y-2.5">
            <div>
              <label className="block text-xs font-semibold text-zinc-600 mb-1">
                Description <span className="font-normal text-zinc-400">(optional)</span>
              </label>
              <input
                type="text"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder={type === 'savings_transfer' ? 'Optional note' : `e.g. ${category}`}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#F5F5F7] border border-zinc-200 text-sm text-zinc-900 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-zinc-600 mb-1.5">Date</label>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setDate(todayISO)}
                  className={`px-3 py-2 rounded-xl text-xs font-semibold border transition ${
                    date === todayISO
                      ? 'bg-zinc-100 border-zinc-950 text-zinc-900'
                      : 'bg-[#F5F5F7] border-zinc-200 text-zinc-600'
                  }`}
                >
                  Today
                </button>
                <button
                  type="button"
                  onClick={() => setDate(yesterdayISO)}
                  className={`px-3 py-2 rounded-xl text-xs font-semibold border transition ${
                    date === yesterdayISO
                      ? 'bg-zinc-100 border-zinc-950 text-zinc-900'
                      : 'bg-[#F5F5F7] border-zinc-200 text-zinc-600'
                  }`}
                >
                  Yesterday
                </button>
                <input
                  type="date"
                  required
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="flex-1 px-2.5 py-2 rounded-xl bg-[#F5F5F7] border border-zinc-200 text-xs text-zinc-700 focus:outline-none"
                />
              </div>
            </div>
          </div>

          {!showNotes ? (
            <button
              type="button"
              onClick={() => setShowNotes(true)}
              className="text-xs font-semibold text-zinc-500 hover:text-zinc-900"
            >
              + Add a note
            </button>
          ) : (
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Extra note..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#F5F5F7] border border-zinc-200 text-xs text-zinc-900 focus:outline-none"
            />
          )}

          {error && (
            <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-600 font-medium flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={
              submitting ||
              (type === 'savings_transfer' &&
                !editTx &&
                (!selectedGoal || (Number(selectedGoal.target_amount) > 0 && selectedGoalRemaining <= 0)))
            }
            className={`w-full py-3.5 rounded-2xl text-white font-bold text-sm shadow-lg flex items-center justify-center gap-2 transition disabled:opacity-60 ${submitBtnColor}`}
          >
            {submitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" /> Saving...
              </>
            ) : editTx ? (
              'Save Changes'
            ) : type === 'savings_transfer' ? (
              'Transfer to Goal'
            ) : isSplitOrLent ? (
              'Save Split / Lent'
            ) : (
              `Save ${type === 'income' ? 'Income' : 'Expense'}`
            )}
          </button>
        </form>
      </div>
    </div>,
    document.body
  );
}
