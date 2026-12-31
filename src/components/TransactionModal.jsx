import React, { useEffect, useState } from 'react';
import { X, Plus, Check } from 'lucide-react';
import { useFinance } from '../context/FinanceContext';
import { DEFAULT_INCOME_CATEGORIES } from '../utils/finance';
import { toISODate } from '../utils/format';

export default function TransactionModal({ isOpen, onClose, initialType = 'expense', editTx = null }) {
  const {
    state,
    allExpenseCategories,
    addTransaction,
    updateTransaction,
    addCustomCategory,
    contributeToGoal,
  } = useFinance();

  const [type, setType] = useState(initialType);
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState('Food');
  const [description, setDescription] = useState('');
  const [date, setDate] = useState(toISODate(new Date()));
  const [notes, setNotes] = useState('');
  const [goalId, setGoalId] = useState('');
  const [newCat, setNewCat] = useState('');
  const [showNewCat, setShowNewCat] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setError('');
    if (editTx) {
      setType(editTx.type);
      setAmount(String(editTx.amount));
      setCategory(editTx.category);
      setDescription(editTx.description);
      setDate(editTx.date?.slice(0, 10) || toISODate(new Date()));
      setNotes(editTx.notes || '');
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
      setDate(toISODate(new Date()));
      setNotes('');
      setGoalId(state.savings_goals[0]?.id || '');
    }
  }, [isOpen, editTx, initialType]);

  if (!isOpen) return null;

  const categories =
    type === 'income' ? DEFAULT_INCOME_CATEGORIES : allExpenseCategories;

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
      setError('Please enter a non-zero amount (negative values are allowed).');
      return;
    }

    setSubmitting(true);
    try {
      if (type === 'savings_transfer' && !editTx) {
        if (!goalId) throw new Error('Please create or select a savings goal first.');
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

  return (
    <div className="fixed inset-0 z-50 bg-orange-900/20 backdrop-blur-xs flex items-end sm:items-center justify-center">
      <div className="bg-[#FFFDFB] w-full max-w-md rounded-t-3xl sm:rounded-3xl p-5 max-h-[92vh] overflow-y-auto shadow-2xl">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-bold text-orange-900">
            {editTx ? 'Edit Transaction' : 'New Transaction'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-orange-50/80 flex items-center justify-center text-slate-500 hover:bg-zinc-200"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {!editTx && (
          <div className="grid grid-cols-3 gap-1.5 p-1 bg-orange-50/80 rounded-2xl mb-4">
            {[
              { id: 'expense', label: 'Expense' },
              { id: 'income', label: 'Income' },
              { id: 'savings_transfer', label: 'Save to Goal' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setType(tab.id);
                  if (tab.id === 'income') setCategory('Salary');
                  else if (tab.id === 'expense') setCategory(allExpenseCategories[0] || 'Food');
                }}
                className={`py-2 text-xs font-semibold rounded-xl transition ${
                  type === tab.id
                    ? 'bg-orange-600 text-white shadow-xs'
                    : 'text-slate-600 hover:text-orange-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-500 mb-1">Amount</label>
            <input
              type="number"
              step="0.01"
              required
              autoFocus
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="0.00 (negative allowed)"
              className="w-full px-4 py-3 rounded-2xl bg-[#FFF7F2] border border-orange-100 text-2xl font-bold tabular-nums text-orange-900 focus:outline-none focus:ring-2 focus:ring-amber-500/30"
            />
          </div>

          {type === 'savings_transfer' && !editTx ? (
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Target Savings Goal</label>
              {state.savings_goals.length === 0 ? (
                <p className="text-xs text-amber-700 bg-amber-50 p-3 rounded-xl">
                  No savings goals yet. Create one in the Goals tab first!
                </p>
              ) : (
                <select
                  value={goalId}
                  onChange={(e) => setGoalId(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFF7F2] border border-orange-100 text-sm focus:outline-none"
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
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-semibold text-slate-600">Category</label>
                {type === 'expense' && (
                  <button
                    type="button"
                    onClick={() => setShowNewCat((v) => !v)}
                    className="text-xs font-semibold text-orange-700 flex items-center gap-1"
                  >
                    <Plus className="w-3.5 h-3.5" /> Custom
                  </button>
                )}
              </div>

              {showNewCat && (
                <div className="flex gap-2 mb-2">
                  <input
                    type="text"
                    value={newCat}
                    onChange={(e) => setNewCat(e.target.value)}
                    placeholder="New category name"
                    className="flex-1 px-3 py-2 rounded-xl bg-[#FFF7F2] border border-orange-100 text-xs focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={handleAddCustomCat}
                    className="px-3 py-2 rounded-xl bg-amber-600 text-white text-xs font-semibold"
                  >
                    <Check className="w-4 h-4" />
                  </button>
                </div>
              )}

              <div className="flex flex-wrap gap-1.5 max-h-28 overflow-y-auto">
                {categories.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategory(cat)}
                    className={`px-3 py-1.5 rounded-full text-xs font-medium border transition ${
                      category === cat
                        ? 'bg-orange-600 text-white border-orange-600'
                        : 'bg-[#FFF7F2] text-slate-600 border-orange-100 hover:bg-orange-50/80'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Description</label>
              <input
                type="text"
                required={type !== 'savings_transfer'}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder={type === 'savings_transfer' ? 'Optional note' : 'e.g. Lunch, Uber'}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFF7F2] border border-orange-100 text-sm focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Date</label>
              <input
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl bg-[#FFF7F2] border border-orange-100 text-sm focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Notes (optional)</label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Add extra context..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFF7F2] border border-orange-100 text-sm focus:outline-none"
            />
          </div>

          {error && (
            <div className="p-2.5 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 font-medium">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3.5 rounded-xl bg-orange-600 hover:bg-orange-700 text-white font-semibold text-sm transition disabled:opacity-60"
          >
            {submitting
              ? 'Saving...'
              : editTx
                ? 'Save Changes'
                : type === 'savings_transfer'
                  ? 'Transfer to Savings Goal'
                  : `Add ${type === 'income' ? 'Income' : 'Expense'}`}
          </button>
        </form>
      </div>
    </div>
  );
}
