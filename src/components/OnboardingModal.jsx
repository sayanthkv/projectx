import React, { useState } from 'react';
import { Sparkles, CheckCircle2, Calendar } from 'lucide-react';
import { useFinance } from '../context/FinanceContext';
import { CURRENCY_CONFIG, getBudgetPeriod } from '../utils/format';
import CycleCalendarPicker from './CycleCalendarPicker';

export default function OnboardingModal() {
  const { state, completeOnboarding } = useFinance();
  const defaultPeriod = getBudgetPeriod(new Date(), state.profile.budget_start_day || 14);
  const [form, setForm] = useState({
    name: state.profile.name || '',
    monthly_income: state.profile.monthly_income || '',
    opening_balance: state.profile.opening_balance || '',
    monthly_budget: state.profile.monthly_budget || '',
    daily_budget: state.profile.daily_budget || '',
    currency: state.profile.currency || 'INR',
    budget_start_day: state.profile.budget_start_day || 14,
    cycle_mode: 'recurring',
    cycle_start_date: defaultPeriod.startISO,
    cycle_end_date: defaultPeriod.endISO,
  });
  const [showCalendar, setShowCalendar] = useState(false);
  const [saving, setSaving] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setSaving(true);
    try {
      await completeOnboarding({
        name: form.name.trim() || 'Sayanth',
        monthly_income: Number(form.monthly_income) || 0,
        opening_balance: Number(form.opening_balance) || 0,
        monthly_budget: Number(form.monthly_budget) || 0,
        daily_budget: Number(form.daily_budget) || 0,
        currency: form.currency,
        budget_start_day: Math.max(1, Math.min(31, Number(form.budget_start_day) || 14)),
        cycle_start_date: form.cycle_mode === 'custom' ? form.cycle_start_date : null,
        cycle_end_date: form.cycle_mode === 'custom' ? form.cycle_end_date : null,
      });
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-zinc-900/35 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="bg-white w-full max-w-md rounded-t-3xl sm:rounded-3xl p-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] max-h-[92vh] overflow-y-auto shadow-2xl">
        <div className="flex items-center gap-2.5 mb-2">
          <div className="w-9 h-9 rounded-xl bg-zinc-100 text-zinc-900 flex items-center justify-center">
            <Sparkles className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-zinc-900">Set up your finances</h2>
            <p className="text-xs text-zinc-500">You can change these anytime in Settings.</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 mt-5">
          <div>
            <label className="block text-xs font-semibold text-zinc-600 mb-1">Your Name</label>
            <input
              type="text"
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="e.g. Sayanth"
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#F5F5F7] border border-zinc-200 text-sm text-zinc-900 focus:outline-none focus:ring-2 focus:ring-zinc-900/25"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-zinc-600 mb-1">Currency</label>
              <select
                value={form.currency}
                onChange={(e) => setForm({ ...form, currency: e.target.value })}
                className="w-full px-3 py-2.5 rounded-xl bg-[#F5F5F7] border border-zinc-200 text-sm text-zinc-900 focus:outline-none"
              >
                {Object.entries(CURRENCY_CONFIG).map(([code, cfg]) => (
                  <option key={code} value={code}>
                    {cfg.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-600 mb-1">
                Monthly Cycle Start
              </label>
              <button
                type="button"
                onClick={() => setShowCalendar((v) => !v)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#F5F5F7] border border-zinc-200 text-sm font-semibold text-zinc-800 flex items-center justify-between hover:bg-zinc-100"
              >
                <span>
                  {form.cycle_mode === 'custom'
                    ? 'Custom Range'
                    : `Day ${form.budget_start_day}`}
                </span>
                <Calendar className="w-4 h-4 text-zinc-900" />
              </button>
            </div>
          </div>

          {showCalendar && (
            <div className="space-y-2 animate-fade-up">
              <div className="grid grid-cols-2 gap-1.5 p-1 bg-zinc-100 rounded-xl">
                <button
                  type="button"
                  onClick={() => setForm({ ...form, cycle_mode: 'recurring' })}
                  className={`py-1.5 text-xs font-semibold rounded-lg transition ${
                    form.cycle_mode === 'recurring'
                      ? 'bg-white text-zinc-900 shadow-2xs'
                      : 'text-zinc-500'
                  }`}
                >
                  Recurring Day
                </button>
                <button
                  type="button"
                  onClick={() => setForm({ ...form, cycle_mode: 'custom' })}
                  className={`py-1.5 text-xs font-semibold rounded-lg transition ${
                    form.cycle_mode === 'custom'
                      ? 'bg-white text-zinc-900 shadow-2xs'
                      : 'text-zinc-500'
                  }`}
                >
                  Custom Dates
                </button>
              </div>
              <CycleCalendarPicker
                mode={form.cycle_mode}
                startDay={form.budget_start_day}
                onSelectStartDay={(day) =>
                  setForm({ ...form, budget_start_day: day })
                }
                customStart={form.cycle_start_date}
                customEnd={form.cycle_end_date}
                onSelectCustomRange={(start, end) =>
                  setForm({ ...form, cycle_start_date: start, cycle_end_date: end })
                }
              />
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-zinc-600 mb-1">
              Initial Available Balance
            </label>
            <input
              type="number"
              inputMode="decimal"
              step="0.01"
              required
              value={form.opening_balance}
              onChange={(e) => setForm({ ...form, opening_balance: e.target.value })}
              placeholder="e.g. 25000"
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#F5F5F7] border border-zinc-200 text-sm text-zinc-900 tabular-nums focus:outline-none focus:ring-2 focus:ring-zinc-900/25"
            />
          </div>

          <div className="grid grid-cols-3 gap-2.5">
            <div>
              <label className="block text-[11px] font-semibold text-zinc-600 mb-1">Monthly Income</label>
              <input
                type="number"
                inputMode="decimal"
                step="0.01"
                required
                value={form.monthly_income}
                onChange={(e) => setForm({ ...form, monthly_income: e.target.value })}
                placeholder="60000"
                className="w-full px-3 py-2.5 rounded-xl bg-[#F5F5F7] border border-zinc-200 text-sm text-zinc-900 tabular-nums focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-zinc-600 mb-1">Monthly Budget</label>
              <input
                type="number"
                inputMode="decimal"
                step="0.01"
                required
                value={form.monthly_budget}
                onChange={(e) => setForm({ ...form, monthly_budget: e.target.value })}
                placeholder="18000"
                className="w-full px-3 py-2.5 rounded-xl bg-[#F5F5F7] border border-zinc-200 text-sm text-zinc-900 tabular-nums focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-zinc-600 mb-1">Daily Budget</label>
              <input
                type="number"
                inputMode="decimal"
                step="0.01"
                required
                value={form.daily_budget}
                onChange={(e) => setForm({ ...form, daily_budget: e.target.value })}
                placeholder="600"
                className="w-full px-3 py-2.5 rounded-xl bg-[#F5F5F7] border border-zinc-200 text-sm text-zinc-900 tabular-nums focus:outline-none"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="w-full py-3.5 rounded-xl bg-zinc-950 hover:bg-zinc-800 text-white font-semibold text-sm flex items-center justify-center gap-2 transition"
          >
            <CheckCircle2 className="w-4 h-4" />
            {saving ? 'Saving...' : 'Complete Setup'}
          </button>
        </form>
      </div>
    </div>
  );
}
