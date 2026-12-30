import React, { useState } from 'react';
import { Sliders, Plus, Trash2, AlertTriangle, CheckCircle2, Calendar, Pencil } from 'lucide-react';
import { useFinance } from '../context/FinanceContext';
import { formatCurrency, formatDateDDMMYYYY } from '../utils/format';

export default function BudgetsScreen() {
  const {
    state,
    smartBudget,
    categoryBudgets,
    allExpenseCategories,
    updateProfile,
    upsertBudgetCategory,
    deleteBudgetCategory,
  } = useFinance();

  const currency = state.profile.currency || 'INR';
  const [editingBudgets, setEditingBudgets] = useState(false);
  const [monthlyInput, setMonthlyInput] = useState(String(smartBudget.monthlyBudget));
  const [dailyInput, setDailyInput] = useState(String(smartBudget.todayDailyBudget));
  const [cycleMode, setCycleMode] = useState(
    state.profile.cycle_start_date && state.profile.cycle_end_date ? 'custom' : 'recurring'
  );
  const [startDayInput, setStartDayInput] = useState(String(state.profile.budget_start_day || 14));
  const [customStart, setCustomStart] = useState(
    state.profile.cycle_start_date || smartBudget.period.startISO
  );
  const [customEnd, setCustomEnd] = useState(
    state.profile.cycle_end_date || smartBudget.period.endISO
  );

  const [showAddCat, setShowAddCat] = useState(false);
  const [catName, setCatName] = useState(allExpenseCategories[0] || 'Food');
  const [catLimit, setCatLimit] = useState('');

  async function saveBudgetsAndDates(e) {
    e.preventDefault();
    await updateProfile({
      monthly_budget: Number(monthlyInput) || 0,
      daily_budget: Number(dailyInput) || 0,
      budget_start_day: Math.max(1, Math.min(31, Number(startDayInput) || 14)),
      cycle_start_date: cycleMode === 'custom' ? customStart : null,
      cycle_end_date: cycleMode === 'custom' ? customEnd : null,
    });
    setEditingBudgets(false);
  }

  async function handleAddCatBudget(e) {
    e.preventDefault();
    if (catLimit === '' || Number.isNaN(Number(catLimit))) return;
    await upsertBudgetCategory(catName, Number(catLimit));
    setCatLimit('');
    setShowAddCat(false);
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-[#11382B]">Budgets & Cycle</h1>
          <p className="text-xs text-zinc-500 flex items-center gap-1 mt-0.5">
            <Calendar className="w-3.5 h-3.5 text-emerald-700" />
            {formatDateDDMMYYYY(smartBudget.period.startISO)} –{' '}
            {formatDateDDMMYYYY(smartBudget.period.endISO)}
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setMonthlyInput(String(smartBudget.monthlyBudget));
            setDailyInput(String(smartBudget.todayDailyBudget));
            setStartDayInput(String(state.profile.budget_start_day || 14));
            setCustomStart(state.profile.cycle_start_date || smartBudget.period.startISO);
            setCustomEnd(state.profile.cycle_end_date || smartBudget.period.endISO);
            setCycleMode(
              state.profile.cycle_start_date && state.profile.cycle_end_date ? 'custom' : 'recurring'
            );
            setEditingBudgets((v) => !v);
          }}
          className="px-3 py-1.5 rounded-xl bg-white border border-zinc-200 text-xs font-semibold text-[#11382B] flex items-center gap-1.5"
        >
          <Sliders className="w-3.5 h-3.5" /> Edit All
        </button>
      </div>

      {editingBudgets && (
        <form
          onSubmit={saveBudgetsAndDates}
          className="bg-white rounded-3xl p-4 border border-emerald-200 shadow-xs space-y-3"
        >
          <h3 className="text-xs font-bold text-[#11382B]">Edit Budgets & Monthly Cycle Dates</h3>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-semibold text-zinc-500 mb-1">
                Monthly Budget ({currency})
              </label>
              <input
                type="number"
                step="0.01"
                required
                value={monthlyInput}
                onChange={(e) => setMonthlyInput(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-zinc-50 border border-zinc-200 text-sm font-bold tabular-nums"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-zinc-500 mb-1">
                Daily Budget ({currency})
              </label>
              <input
                type="number"
                step="0.01"
                required
                value={dailyInput}
                onChange={(e) => setDailyInput(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-zinc-50 border border-zinc-200 text-sm font-bold tabular-nums"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-zinc-500 mb-1.5">
              Monthly Cycle Dates
            </label>
            <div className="grid grid-cols-2 gap-1.5 p-1 bg-zinc-100 rounded-xl mb-2.5">
              <button
                type="button"
                onClick={() => setCycleMode('recurring')}
                className={`py-1.5 text-xs font-semibold rounded-lg transition ${
                  cycleMode === 'recurring' ? 'bg-white text-[#11382B] shadow-2xs' : 'text-zinc-500'
                }`}
              >
                Recurring Day (e.g. 14th)
              </button>
              <button
                type="button"
                onClick={() => setCycleMode('custom')}
                className={`py-1.5 text-xs font-semibold rounded-lg transition ${
                  cycleMode === 'custom' ? 'bg-white text-[#11382B] shadow-2xs' : 'text-zinc-500'
                }`}
              >
                Custom Start & End
              </button>
            </div>

            {cycleMode === 'recurring' ? (
              <div>
                <label className="block text-[11px] text-zinc-500 mb-1">
                  Day of month your cycle starts (1–31)
                </label>
                <input
                  type="number"
                  min={1}
                  max={31}
                  required
                  value={startDayInput}
                  onChange={(e) => setStartDayInput(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-zinc-50 border border-zinc-200 text-sm font-bold tabular-nums"
                />
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[10px] text-zinc-500 mb-1">Start Date</label>
                  <input
                    type="date"
                    required
                    value={customStart}
                    onChange={(e) => setCustomStart(e.target.value)}
                    className="w-full px-2.5 py-2 rounded-xl bg-zinc-50 border border-zinc-200 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[10px] text-zinc-500 mb-1">End Date</label>
                  <input
                    type="date"
                    required
                    value={customEnd}
                    onChange={(e) => setCustomEnd(e.target.value)}
                    className="w-full px-2.5 py-2 rounded-xl bg-zinc-50 border border-zinc-200 text-xs"
                  />
                </div>
              </div>
            )}
          </div>

          <div className="flex gap-2">
            <button
              type="submit"
              className="flex-1 py-2.5 rounded-xl bg-[#11382B] text-white text-xs font-semibold"
            >
              Save Changes
            </button>
            <button
              type="button"
              onClick={() => setEditingBudgets(false)}
              className="px-4 py-2.5 rounded-xl bg-zinc-100 text-zinc-600 text-xs font-semibold"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {/* Daily & Monthly Budget Card */}
      <div className="bg-white rounded-3xl p-4.5 border border-zinc-200/70 shadow-xs space-y-4">
        <div>
          <div className="flex items-center justify-between mb-2">
            <h2 className="text-sm font-bold text-[#11382B]">Daily Budget</h2>
            <span className="text-[11px] font-medium text-zinc-500">
              Independent target (no hard limit)
            </span>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <div className="p-2.5 rounded-2xl bg-[#F6F8F6]">
              <p className="text-[10px] text-zinc-500">Daily Target</p>
              <p className="text-sm font-bold tabular-nums text-[#11382B] mt-0.5">
                {formatCurrency(smartBudget.todayDailyBudget, currency)}
              </p>
            </div>
            <div className="p-2.5 rounded-2xl bg-[#F6F8F6]">
              <p className="text-[10px] text-zinc-500">Daily Spent</p>
              <p className="text-sm font-bold tabular-nums text-zinc-800 mt-0.5">
                {formatCurrency(smartBudget.spentToday, currency)}
              </p>
            </div>
            <div className="p-2.5 rounded-2xl bg-[#F6F8F6]">
              <p className="text-[10px] text-zinc-500">Daily Left</p>
              <p
                className={`text-sm font-bold tabular-nums mt-0.5 ${
                  smartBudget.todayRemaining >= 0 ? 'text-emerald-700' : 'text-rose-600'
                }`}
              >
                {formatCurrency(smartBudget.todayRemaining, currency)}
              </p>
            </div>
          </div>
        </div>

        <div className="border-t border-zinc-100 pt-3">
          <div className="flex items-center justify-between mb-2">
            <h2 className="text-sm font-bold text-[#11382B]">Monthly Budget</h2>
            <span className="text-[11px] font-semibold text-zinc-500">
              {smartBudget.period.remainingDays} of {smartBudget.period.totalDays} days left
            </span>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <div className="p-2.5 rounded-2xl bg-[#F6F8F6]">
              <p className="text-[10px] text-zinc-500">Monthly Limit</p>
              <p className="text-sm font-bold tabular-nums text-[#11382B] mt-0.5">
                {formatCurrency(smartBudget.monthlyBudget, currency)}
              </p>
            </div>
            <div className="p-2.5 rounded-2xl bg-[#F6F8F6]">
              <p className="text-[10px] text-zinc-500">Monthly Spent</p>
              <p className="text-sm font-bold tabular-nums text-zinc-800 mt-0.5">
                {formatCurrency(smartBudget.monthlySpent, currency)}
              </p>
            </div>
            <div className="p-2.5 rounded-2xl bg-[#F6F8F6]">
              <p className="text-[10px] text-zinc-500">Monthly Left</p>
              <p
                className={`text-sm font-bold tabular-nums mt-0.5 ${
                  smartBudget.monthlyRemaining >= 0 ? 'text-emerald-700' : 'text-rose-600'
                }`}
              >
                {formatCurrency(smartBudget.monthlyRemaining, currency)}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Category Budgets */}
      <div className="bg-white rounded-3xl p-4.5 border border-zinc-200/70 shadow-xs space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-sm font-bold text-[#11382B]">Category Budgets</h2>
            <p className="text-[11px] text-zinc-500">Tap edit or add category limits</p>
          </div>
          <button
            type="button"
            onClick={() => setShowAddCat((v) => !v)}
            className="px-3 py-1.5 rounded-xl bg-emerald-50 text-emerald-800 text-xs font-semibold flex items-center gap-1"
          >
            <Plus className="w-3.5 h-3.5" /> Add / Edit
          </button>
        </div>

        {showAddCat && (
          <form onSubmit={handleAddCatBudget} className="p-3 rounded-2xl bg-zinc-50 space-y-2.5">
            <div className="grid grid-cols-2 gap-2">
              <select
                value={catName}
                onChange={(e) => setCatName(e.target.value)}
                className="px-3 py-2 rounded-xl bg-white border border-zinc-200 text-xs font-medium"
              >
                {allExpenseCategories.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
              <input
                type="number"
                step="0.01"
                required
                value={catLimit}
                onChange={(e) => setCatLimit(e.target.value)}
                placeholder="Monthly limit"
                className="px-3 py-2 rounded-xl bg-white border border-zinc-200 text-xs font-bold tabular-nums"
              />
            </div>
            <button
              type="submit"
              className="w-full py-2 rounded-xl bg-[#11382B] text-white text-xs font-semibold"
            >
              Save Category Budget
            </button>
          </form>
        )}

        {categoryBudgets.length === 0 ? (
          <p className="text-xs text-zinc-400 text-center py-5">
            No category budgets yet. Add one to track Food, Transport, or Shopping limits.
          </p>
        ) : (
          <div className="space-y-3">
            {categoryBudgets.map((cb) => {
              const barWidth = Math.min(100, Math.max(0, cb.pct));
              return (
                <div key={cb.id} className="p-3 rounded-2xl bg-[#FAFBF9] border border-zinc-100">
                  <div className="flex items-center justify-between mb-1.5">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-zinc-900">{cb.category}</span>
                      {cb.status === 'exceeded' && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-rose-100 text-rose-700 text-[10px] font-bold">
                          <AlertTriangle className="w-3 h-3" /> Exceeded
                        </span>
                      )}
                      {cb.status === 'warning_90' && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10px] font-bold">
                          90%+ Used
                        </span>
                      )}
                      {cb.status === 'warning_75' && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-yellow-100 text-yellow-800 text-[10px] font-bold">
                          75%+ Used
                        </span>
                      )}
                      {cb.status === 'healthy' && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[10px] font-semibold">
                          <CheckCircle2 className="w-3 h-3" /> On track
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => {
                          setCatName(cb.category);
                          setCatLimit(String(cb.monthly_limit));
                          setShowAddCat(true);
                        }}
                        className="text-zinc-400 hover:text-[#11382B] p-1"
                        aria-label={`Edit ${cb.category} budget`}
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteBudgetCategory(cb.id)}
                        className="text-zinc-400 hover:text-rose-600 p-1"
                        aria-label={`Remove ${cb.category} budget`}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="flex items-center justify-between text-[11px] text-zinc-600 mb-1.5 tabular-nums">
                    <span>
                      {formatCurrency(cb.spent, currency)} spent of{' '}
                      {formatCurrency(cb.monthly_limit, currency)}
                    </span>
                    <span className="font-semibold">{Math.round(cb.pct)}%</span>
                  </div>

                  <div className="h-2 w-full bg-zinc-200/70 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all ${
                        cb.status === 'exceeded'
                          ? 'bg-rose-500'
                          : cb.status === 'warning_90'
                            ? 'bg-amber-500'
                            : cb.status === 'warning_75'
                              ? 'bg-yellow-500'
                              : 'bg-emerald-600'
                      }`}
                      style={{ width: `${barWidth}%` }}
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
}
