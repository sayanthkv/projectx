import React, { useState } from 'react';
import {
  Calendar,
  Download,
  LogOut,
  RotateCcw,
  RefreshCw,
  CheckCircle2,
} from 'lucide-react';
import { useFinance } from '../context/FinanceContext';
import { CURRENCY_CONFIG, getBudgetPeriod } from '../utils/format';
import { exportTransactionsCSV } from '../utils/csv';
import CycleCalendarPicker from './CycleCalendarPicker';

export default function ProfileScreen() {
  const {
    user,
    isOnline,
    pendingSyncCount,
    syncNow,
    state,
    smartBudget,
    updateProfile,
    signOut,
    clearAllData,
  } = useFinance();

  const defaultPeriod = getBudgetPeriod(new Date(), state.profile.budget_start_day || 14);

  const [form, setForm] = useState({
    name: state.profile.name || '',
    currency: state.profile.currency || 'INR',
    monthly_income: state.profile.monthly_income ?? 0,
    opening_balance: state.profile.opening_balance ?? 0,
    monthly_budget: state.profile.monthly_budget ?? 0,
    daily_budget: state.profile.daily_budget ?? 0,
    budget_start_day: state.profile.budget_start_day || 14,
    cycle_mode:
      state.profile.cycle_start_date && state.profile.cycle_end_date ? 'custom' : 'recurring',
    cycle_start_date: state.profile.cycle_start_date || defaultPeriod.startISO,
    cycle_end_date: state.profile.cycle_end_date || defaultPeriod.endISO,
  });

  const [showCalendar, setShowCalendar] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);

  async function handleSaveSettings(e) {
    e.preventDefault();
    await updateProfile({
      name: form.name.trim(),
      currency: form.currency,
      monthly_income: Number(form.monthly_income) || 0,
      opening_balance: Number(form.opening_balance) || 0,
      monthly_budget: Number(form.monthly_budget) || 0,
      daily_budget: Number(form.daily_budget) || 0,
      budget_start_day: Math.max(1, Math.min(31, Number(form.budget_start_day) || 14)),
      cycle_start_date: form.cycle_mode === 'custom' ? form.cycle_start_date : null,
      cycle_end_date: form.cycle_mode === 'custom' ? form.cycle_end_date : null,
    });
  }

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-bold text-slate-700">Settings</h1>
        <p className="text-xs text-slate-500">{user?.email || 'Personal Account'}</p>
      </div>

      {/* Budget, Balance & Cycle Settings */}
      <form
        onSubmit={handleSaveSettings}
        className="bg-[#FBFBF9] rounded-3xl p-4.5 border border-slate-200/80 space-y-3"
      >
        <h2 className="text-sm font-bold text-slate-700">Budget & Account Setup</h2>

        <div className="grid grid-cols-2 gap-2.5">
          <div>
            <label className="block text-[11px] font-semibold text-slate-700 mb-1">Name</label>
            <input
              type="text"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="w-full px-3 py-2 rounded-xl bg-[#F3F4F2] border border-slate-200/80 text-xs font-medium text-slate-700"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-700 mb-1">Currency</label>
            <select
              value={form.currency}
              onChange={(e) => setForm({ ...form, currency: e.target.value })}
              className="w-full px-3 py-2 rounded-xl bg-[#F3F4F2] border border-slate-200/80 text-xs text-slate-700"
            >
              {Object.entries(CURRENCY_CONFIG).map(([code, cfg]) => (
                <option key={code} value={code}>
                  {cfg.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <div>
            <label className="block text-[11px] font-semibold text-slate-700 mb-1">
              Opening Balance
            </label>
            <input
              type="number"
              step="0.01"
              value={form.opening_balance}
              onChange={(e) => setForm({ ...form, opening_balance: e.target.value })}
              className="w-full px-3 py-2 rounded-xl bg-[#F3F4F2] border border-slate-200/80 text-xs font-bold tabular-nums text-slate-700"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-700 mb-1">
              Monthly Income
            </label>
            <input
              type="number"
              step="0.01"
              value={form.monthly_income}
              onChange={(e) => setForm({ ...form, monthly_income: e.target.value })}
              className="w-full px-3 py-2 rounded-xl bg-[#F3F4F2] border border-slate-200/80 text-xs font-bold tabular-nums text-slate-700"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-700 mb-1">
              Monthly Budget
            </label>
            <input
              type="number"
              step="0.01"
              value={form.monthly_budget}
              onChange={(e) => setForm({ ...form, monthly_budget: e.target.value })}
              className="w-full px-3 py-2 rounded-xl bg-[#F3F4F2] border border-slate-200/80 text-xs font-bold tabular-nums text-slate-700"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-700 mb-1">
              Daily Budget
            </label>
            <input
              type="number"
              step="0.01"
              value={form.daily_budget}
              onChange={(e) => setForm({ ...form, daily_budget: e.target.value })}
              className="w-full px-3 py-2 rounded-xl bg-[#F3F4F2] border border-slate-200/80 text-xs font-bold tabular-nums text-slate-700"
            />
          </div>
        </div>

        <div>
          <label className="block text-[11px] font-semibold text-slate-700 mb-1">
            Monthly Cycle Dates
          </label>
          <button
            type="button"
            onClick={() => setShowCalendar((v) => !v)}
            className="w-full px-3.5 py-2.5 rounded-xl bg-[#F3F4F2] border border-slate-200/80 text-xs font-semibold text-slate-700 flex items-center justify-between"
          >
            <span>
              {form.cycle_mode === 'custom'
                ? `${form.cycle_start_date} to ${form.cycle_end_date}`
                : `Repeats every month on Day ${form.budget_start_day}`}
            </span>
            <Calendar className="w-4 h-4 text-slate-500" />
          </button>
        </div>

        {showCalendar && (
          <div className="space-y-2 animate-fade-up">
            <div className="grid grid-cols-2 gap-1.5 p-1 bg-slate-100 rounded-xl">
              <button
                type="button"
                onClick={() => setForm({ ...form, cycle_mode: 'recurring' })}
                className={`py-1.5 text-xs font-semibold rounded-lg transition ${
                  form.cycle_mode === 'recurring' ? 'bg-[#FBFBF9] text-slate-700' : 'text-slate-700'
                }`}
              >
                Recurring Day
              </button>
              <button
                type="button"
                onClick={() => setForm({ ...form, cycle_mode: 'custom' })}
                className={`py-1.5 text-xs font-semibold rounded-lg transition ${
                  form.cycle_mode === 'custom' ? 'bg-[#FBFBF9] text-slate-700' : 'text-slate-700'
                }`}
              >
                Custom Dates
              </button>
            </div>
            <CycleCalendarPicker
              mode={form.cycle_mode}
              startDay={form.budget_start_day}
              onSelectStartDay={(day) => setForm({ ...form, budget_start_day: day })}
              customStart={form.cycle_start_date}
              customEnd={form.cycle_end_date}
              onSelectCustomRange={(start, end) =>
                setForm({ ...form, cycle_start_date: start, cycle_end_date: end })
              }
            />
          </div>
        )}

        <button
          type="submit"
          className="w-full py-3 rounded-xl bg-[#5B7083] hover:bg-[#4A5D6E] text-[#FBFBF9] text-xs font-semibold flex items-center justify-center gap-1.5"
        >
          <CheckCircle2 className="w-4 h-4" /> Save Changes
        </button>
      </form>

      {/* Sync & Export */}
      <div className="bg-[#FBFBF9] rounded-3xl p-4 border border-slate-200/80 grid grid-cols-2 gap-2.5">
        <button
          type="button"
          onClick={syncNow}
          disabled={!isOnline}
          className="py-2.5 px-3 rounded-xl bg-slate-100 text-slate-700 text-xs font-semibold flex items-center justify-center gap-1.5 disabled:opacity-50"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          {pendingSyncCount > 0 ? `Sync (${pendingSyncCount})` : 'Sync Cloud'}
        </button>
        <button
          type="button"
          onClick={() =>
            exportTransactionsCSV(
              state.transactions,
              `project-x-${smartBudget.period.startISO}.csv`
            )
          }
          className="py-2.5 px-3 rounded-xl bg-[#F3F4F2] border border-slate-200/80 text-slate-700 text-xs font-semibold flex items-center justify-center gap-1.5"
        >
          <Download className="w-3.5 h-3.5" /> Export CSV
        </button>
      </div>

      {/* Reset & Logout */}
      <div className="space-y-2">
        {!confirmClear ? (
          <button
            type="button"
            onClick={() => setConfirmClear(true)}
            className="w-full py-3 rounded-2xl bg-[#FBFBF9] border border-rose-200 text-rose-500 text-xs font-semibold flex items-center justify-center gap-2"
          >
            <RotateCcw className="w-4 h-4" /> Delete All Data & Start Fresh
          </button>
        ) : (
          <div className="p-3 rounded-2xl bg-rose-50 border border-rose-200 space-y-2">
            <p className="text-xs font-semibold text-rose-600 text-center">
              Delete all transactions, budgets, and goals?
            </p>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={async () => {
                  await clearAllData();
                  setConfirmClear(false);
                }}
                className="py-2 rounded-xl bg-rose-500 text-[#FBFBF9] text-xs font-bold"
              >
                Yes, Delete All
              </button>
              <button
                type="button"
                onClick={() => setConfirmClear(false)}
                className="py-2 rounded-xl bg-[#FBFBF9] border border-rose-200 text-slate-700 text-xs font-semibold"
              >
                Cancel
              </button>
            </div>
          </div>
        )}

        <button
          type="button"
          onClick={signOut}
          className="w-full py-3 rounded-2xl bg-rose-50 border border-rose-200 text-rose-500 text-xs font-semibold flex items-center justify-center gap-2"
        >
          <LogOut className="w-4 h-4" /> Log Out
        </button>
      </div>
    </div>
  );
}
