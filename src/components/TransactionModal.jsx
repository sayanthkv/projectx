import React, { useEffect, useState } from 'react';
import { X, Plus, Check, Loader2 } from 'lucide-react';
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
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setError('');
    setShowNewCat(false);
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
    setAmount(String(current + val));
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
        ? 'bg-blue-600 hover:bg-blue-700 shadow-blue-600/20'
        : 'bg-rose-500 hover:bg-rose-600 shadow-rose-500/20';

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/30 backdrop-blur-xs flex items-end sm:items-center justify-center">
      <div className="bg-white w-full max-w-md rounded-t-3xl sm:rounded-3xl p-5 max-h-[92vh] overflow-y-auto shadow-2xl animate-fade-up">
        {/* Header */}
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-bold text-slate-800">
            {editTx ? 'Edit Entry' : 'Quick Add'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center text-slate-500 hover:bg-slate-200 transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Type Switcher */}
        {!editTx && (
          <div className="grid grid-cols-3 gap-1.5 p-1 bg-slate-100 rounded-2xl mb-4">
            {[
              { id: 'expense', label: 'Expense', active: 'bg-rose-500 text-white shadow-xs' },
              { id: 'income', label: 'Income', active: 'bg-emerald-600 text-white shadow-xs' },
              { id: 'savings_transfer', label: 'To Goal', active: 'bg-blue-600 text-white shadow-xs' },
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
                  type === tab.id ? tab.active : 'text-slate-600 hover:text-slate-800'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Amount Input + Quick Amount Chips */}
          <div className="p-4 rounded-2xl bg-[#F6F8FB] border border-slate-200/70 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                Amount
              </span>
              {amount && (
                <button
                  type="button"
                  onClick={() => setAmount('')}
                  className="text-[11px] font-semibold text-blue-600 hover:underline"
                >
                  Clear
                </button>
              )}
            </div>
            <div className="flex items-center gap-2">
              <span className="text-2xl font-bold text-slate-400">₹</span>
              <input
                type="number"
                step="0.01"
                required
                autoFocus
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="0"
                className="w-full bg-transparent text-3xl font-extrabold tabular-nums text-slate-800 focus:outline-none"
              />
            </div>

            <div className="flex gap-1.5 overflow-x-auto no-scrollbar pt-1">
              {QUICK_AMOUNTS.map((val) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => addQuickAmount(val)}
                  className="px-2.5 py-1 rounded-full bg-white border border-slate-200 text-[11px] font-semibold text-slate-600 hover:border-blue-300 hover:text-blue-600 shrink-0 transition"
                >
                  +₹{val}
                </button>
              ))}
            </div>
          </div>

          {/* Goal Selector OR Visual Icon Category Grid */}
          {type === 'savings_transfer' && !editTx ? (
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">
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
                  className="w-full px-3.5 py-3 rounded-xl bg-[#F6F8FB] border border-slate-200 text-sm font-semibold text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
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
                <label className="text-xs font-semibold text-slate-600">Category</label>
                {type === 'expense' && (
                  <button
                    type="button"
                    onClick={() => setShowNewCat((v) => !v)}
                    className="text-xs font-semibold text-blue-600 flex items-center gap-1"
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
                    className="flex-1 px-3 py-2 rounded-xl bg-[#F6F8FB] border border-slate-200 text-xs text-slate-800 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={handleAddCustomCat}
                    className="px-3 py-2 rounded-xl bg-blue-600 text-white text-xs font-semibold"
                  >
                    <Check className="w-4 h-4" />
                  </button>
                </div>
              )}

              <div className="grid grid-cols-4 gap-1.5 max-h-40 overflow-y-auto pr-0.5">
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
                          ? 'bg-blue-50 border-blue-500 text-blue-700 shadow-2xs'
                          : 'bg-[#F6F8FB] border-slate-200/60 text-slate-600 hover:bg-slate-100'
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

          {/* Description (optional) + Quick Date */}
          <div className="space-y-2.5">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                What was it for? <span className="font-normal text-slate-400">(optional)</span>
              </label>
              <input
                type="text"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder={type === 'savings_transfer' ? 'Optional note' : `e.g. ${category}`}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#F6F8FB] border border-slate-200 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">Date</label>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setDate(todayISO)}
                  className={`px-3 py-2 rounded-xl text-xs font-semibold border transition ${
                    date === todayISO
                      ? 'bg-blue-50 border-blue-500 text-blue-700'
                      : 'bg-[#F6F8FB] border-slate-200 text-slate-600'
                  }`}
                >
                  Today
                </button>
                <button
                  type="button"
                  onClick={() => setDate(yesterdayISO)}
                  className={`px-3 py-2 rounded-xl text-xs font-semibold border transition ${
                    date === yesterdayISO
                      ? 'bg-blue-50 border-blue-500 text-blue-700'
                      : 'bg-[#F6F8FB] border-slate-200 text-slate-600'
                  }`}
                >
                  Yesterday
                </button>
                <input
                  type="date"
                  required
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="flex-1 px-2.5 py-2 rounded-xl bg-[#F6F8FB] border border-slate-200 text-xs text-slate-700 focus:outline-none"
                />
              </div>
            </div>
          </div>

          {!showNotes ? (
            <button
              type="button"
              onClick={() => setShowNotes(true)}
              className="text-xs font-semibold text-slate-500 hover:text-blue-600"
            >
              + Add a note
            </button>
          ) : (
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Extra note..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#F6F8FB] border border-slate-200 text-xs text-slate-800 focus:outline-none"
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
            ) : (
              `Save ${type === 'income' ? 'Income' : 'Expense'}`
            )}
          </button>
        </form>
      </div>
    </div>
  );
}
