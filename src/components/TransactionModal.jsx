import React, { useEffect, useState } from 'react';
import { X, Plus, Check, Loader2, Users } from 'lucide-react';
import { useFinance } from '../context/FinanceContext';
import { DEFAULT_INCOME_CATEGORIES } from '../utils/finance';
import { addDaysISO, toISODate } from '../utils/format';
import { getCategoryIcon } from '../utils/icons';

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

  // Split / Lent state
  const [isSplitOrLent, setIsSplitOrLent] = useState(false);
  const [friendName, setFriendName] = useState('');
  const [owedAmount, setOwedAmount] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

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
      setGoalId(state.savings_goals[0]?.id || '');
    }
  }, [isOpen, editTx, initialType]);

  if (!isOpen) return null;

  const categories =
    type === 'income' ? DEFAULT_INCOME_CATEGORIES : allExpenseCategories;

  function addQuickAmount(val) {
    const current = Number(amount) || 0;
    const next = current + val;
    setAmount(String(next));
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
      ? 'bg-[#2F855A] hover:bg-[#276749]'
      : type === 'savings_transfer'
        ? 'bg-[#2C6E6B] hover:bg-[#235855]'
        : 'bg-[#C53030] hover:bg-[#9B2C2C]';

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/25 backdrop-blur-xs flex items-end sm:items-center justify-center">
      <div className="bg-white w-full max-w-md rounded-t-3xl sm:rounded-3xl p-5 max-h-[92vh] overflow-y-auto shadow-2xl animate-fade-up">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-bold text-gray-800">
            {editTx ? 'Edit Entry' : 'Quick Add'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center text-gray-500 hover:bg-gray-200 transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {!editTx && (
          <div className="grid grid-cols-3 gap-1.5 p-1 bg-gray-100 rounded-2xl mb-4">
            {[
              { id: 'expense', label: 'Expense', active: 'bg-[#C53030] text-white shadow-2xs' },
              { id: 'income', label: 'Income', active: 'bg-[#2F855A] text-white shadow-2xs' },
              { id: 'savings_transfer', label: 'To Goal', active: 'bg-[#2C6E6B] text-white shadow-2xs' },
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
                  type === tab.id ? tab.active : 'text-gray-600 hover:text-gray-800'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Amount Box */}
          <div className="p-4 rounded-2xl bg-[#F8F9FB] border border-gray-200/80 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold text-gray-500 uppercase tracking-wider">
                Amount
              </span>
              {amount && (
                <button
                  type="button"
                  onClick={() => setAmount('')}
                  className="text-[11px] font-semibold text-[#2C6E6B] hover:underline"
                >
                  Clear
                </button>
              )}
            </div>
            <div className="flex items-center gap-2">
              <span className="text-2xl font-bold text-gray-400">₹</span>
              <input
                type="number"
                step="0.01"
                required
                autoFocus
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="0"
                className="w-full bg-transparent text-3xl font-extrabold tabular-nums text-gray-800 focus:outline-none"
              />
            </div>

            <div className="flex gap-1.5 overflow-x-auto no-scrollbar pt-1">
              {QUICK_AMOUNTS.map((val) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => addQuickAmount(val)}
                  className="px-2.5 py-1 rounded-full bg-white border border-gray-200 text-[11px] font-semibold text-gray-600 hover:border-[#2C6E6B] hover:text-[#2C6E6B] shrink-0 transition"
                >
                  +₹{val}
                </button>
              ))}
            </div>
          </div>

          {/* Friend Owes Me / Split Toggle (Expenses only) */}
          {type === 'expense' && !editTx && (
            <div className="rounded-2xl border border-gray-200/80 bg-[#F8F9FB] p-3 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-gray-700 flex items-center gap-1.5">
                  <Users className="w-3.5 h-3.5 text-[#2C6E6B]" />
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
                    isSplitOrLent ? 'bg-[#2C6E6B]' : 'bg-gray-300'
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
                      className="px-3 py-2 rounded-xl bg-white border border-gray-200 text-xs text-gray-800 focus:outline-none"
                    />
                    <input
                      type="number"
                      min="1"
                      step="0.01"
                      value={owedAmount}
                      onChange={(e) => setOwedAmount(e.target.value)}
                      placeholder="Amount owed"
                      className="px-3 py-2 rounded-xl bg-white border border-gray-200 text-xs font-bold tabular-nums text-gray-800 focus:outline-none"
                    />
                  </div>
                  <div className="flex gap-1.5">
                    <button
                      type="button"
                      onClick={() => setOwedAmount(amount || '')}
                      className="px-2.5 py-1 rounded-lg bg-white border border-gray-200 text-[11px] font-semibold text-gray-600 hover:border-[#2C6E6B]"
                    >
                      100% Lent
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const half = ((Number(amount) || 0) / 2).toFixed(2).replace(/\.00$/, '');
                        setOwedAmount(half);
                      }}
                      className="px-2.5 py-1 rounded-lg bg-white border border-gray-200 text-[11px] font-semibold text-gray-600 hover:border-[#2C6E6B]"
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
              <label className="block text-xs font-semibold text-gray-600 mb-1.5">
                Choose Savings Goal
              </label>
              {state.savings_goals.length === 0 ? (
                <p className="text-xs text-amber-700 bg-amber-50 p-3 rounded-xl border border-amber-200">
                  No goals yet. Create one in the Goals tab first!
                </p>
              ) : (
                <select
                  value={goalId}
                  onChange={(e) => setGoalId(e.target.value)}
                  className="w-full px-3.5 py-3 rounded-xl bg-[#F8F9FB] border border-gray-200 text-sm font-semibold text-gray-700 focus:outline-none"
                >
                  {state.savings_goals.map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.name}
                    </option>
                  ))}
                </select>
              )}
            </div>
          ) : (
            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="text-xs font-semibold text-gray-600">Category</label>
                {type === 'expense' && (
                  <button
                    type="button"
                    onClick={() => setShowNewCat((v) => !v)}
                    className="text-xs font-semibold text-[#2C6E6B] flex items-center gap-1"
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
                    className="flex-1 px-3 py-2 rounded-xl bg-[#F8F9FB] border border-gray-200 text-xs text-gray-800 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={handleAddCustomCat}
                    className="px-3 py-2 rounded-xl bg-[#2C6E6B] text-white text-xs font-semibold"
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
                          ? 'bg-[#EEF6F5] border-[#2C6E6B] text-[#2C6E6B]'
                          : 'bg-[#F8F9FB] border-gray-200/70 text-gray-600 hover:bg-gray-100'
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
              <label className="block text-xs font-semibold text-gray-600 mb-1">
                Description <span className="font-normal text-gray-400">(optional)</span>
              </label>
              <input
                type="text"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder={type === 'savings_transfer' ? 'Optional note' : `e.g. ${category}`}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#F8F9FB] border border-gray-200 text-sm text-gray-800 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1.5">Date</label>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setDate(todayISO)}
                  className={`px-3 py-2 rounded-xl text-xs font-semibold border transition ${
                    date === todayISO
                      ? 'bg-[#EEF6F5] border-[#2C6E6B] text-[#2C6E6B]'
                      : 'bg-[#F8F9FB] border-gray-200 text-gray-600'
                  }`}
                >
                  Today
                </button>
                <button
                  type="button"
                  onClick={() => setDate(yesterdayISO)}
                  className={`px-3 py-2 rounded-xl text-xs font-semibold border transition ${
                    date === yesterdayISO
                      ? 'bg-[#EEF6F5] border-[#2C6E6B] text-[#2C6E6B]'
                      : 'bg-[#F8F9FB] border-gray-200 text-gray-600'
                  }`}
                >
                  Yesterday
                </button>
                <input
                  type="date"
                  required
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="flex-1 px-2.5 py-2 rounded-xl bg-[#F8F9FB] border border-gray-200 text-xs text-gray-700 focus:outline-none"
                />
              </div>
            </div>
          </div>

          {!showNotes ? (
            <button
              type="button"
              onClick={() => setShowNotes(true)}
              className="text-xs font-semibold text-gray-500 hover:text-[#2C6E6B]"
            >
              + Add a note
            </button>
          ) : (
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Extra note..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#F8F9FB] border border-gray-200 text-xs text-gray-800 focus:outline-none"
            />
          )}

          {error && (
            <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 font-medium">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className={`w-full py-3.5 rounded-2xl text-white font-bold text-sm shadow-sm flex items-center justify-center gap-2 transition disabled:opacity-60 ${submitBtnColor}`}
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
    </div>
  );
}
