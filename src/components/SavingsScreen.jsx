import React, { useMemo, useState } from 'react';
import { PiggyBank, CheckCircle2, AlertCircle, Calendar, ArrowRight, Sparkles } from 'lucide-react';
import { useFinance } from '../context/FinanceContext';
import { formatCurrency, formatDateDDMMYYYY } from '../utils/format';
import { calculateDailySavings, sortGoalsByPriority } from '../utils/finance';

export default function SavingsScreen({ onNavigate }) {
  const { state, contributeToGoal } = useFinance();
  const currency = state.profile.currency || 'INR';
  const [filter, setFilter] = useState('all'); // 'all' | 'saved' | 'extra'
  const [sweeping, setSweeping] = useState(false);

  const reserve = useMemo(
    () => calculateDailySavings(state.profile, state.transactions, new Date()),
    [state.profile, state.transactions]
  );

  const priorityGoal = useMemo(() => {
    const ordered = sortGoalsByPriority(state.savings_goals);
    return ordered.find((g) => Number(g.current_amount) < Number(g.target_amount)) || ordered[0] || null;
  }, [state.savings_goals]);

  const filteredDays = useMemo(() => {
    if (filter === 'saved') return reserve.days.filter((d) => d.saved > 0);
    if (filter === 'extra') return reserve.days.filter((d) => d.overspent > 0);
    return reserve.days;
  }, [reserve.days, filter]);

  async function handleOneTapSweep() {
    if (!priorityGoal || reserve.netReserve <= 0 || sweeping) return;
    setSweeping(true);
    try {
      await contributeToGoal(
        priorityGoal.id,
        reserve.netReserve,
        'deposit',
        '1-tap Daily Reserve sweep'
      );
    } finally {
      setSweeping(false);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Daily Reserve</h1>
          <p className="text-xs text-slate-500">
            Saved under daily limit vs. extra used
          </p>
        </div>
        <span className="px-2.5 py-1 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-100 text-[11px] font-semibold flex items-center gap-1">
          <Calendar className="w-3 h-3" />
          {reserve.daysUnderLimit}/{reserve.totalElapsedDays}d under
        </span>
      </div>

      {/* Net Daily Reserve Card */}
      <div className="rounded-3xl bg-white p-5 border border-slate-200/80 shadow-xs">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-slate-500">
            Net Daily Reserve (This Cycle)
          </span>
          <span
            className={`w-8 h-8 rounded-full flex items-center justify-center ${
              reserve.netReserve >= 0
                ? 'bg-emerald-50 text-emerald-600'
                : 'bg-rose-50 text-rose-600'
            }`}
          >
            <PiggyBank className="w-4 h-4" />
          </span>
        </div>

        <p
          className={`text-3xl font-extrabold tracking-tight tabular-nums mt-1.5 ${
            reserve.netReserve < 0 ? 'text-rose-600' : 'text-slate-900'
          }`}
        >
          {formatCurrency(reserve.netReserve, currency)}
        </p>

        <div className="grid grid-cols-2 gap-3 mt-4 pt-3.5 border-t border-slate-100">
          <div>
            <p className="text-[11px] text-slate-500">
              Saved ({reserve.daysUnderLimit} {reserve.daysUnderLimit === 1 ? 'day' : 'days'})
            </p>
            <p className="text-sm font-bold tabular-nums text-emerald-600 mt-0.5">
              +{formatCurrency(reserve.totalSaved, currency)}
            </p>
          </div>
          <div>
            <p className="text-[11px] text-slate-500">
              Used extra ({reserve.daysOverLimit} {reserve.daysOverLimit === 1 ? 'day' : 'days'})
            </p>
            <p
              className={`text-sm font-bold tabular-nums mt-0.5 ${
                reserve.totalExtraUsed > 0 ? 'text-rose-600' : 'text-slate-700'
              }`}
            >
              {reserve.totalExtraUsed > 0
                ? `-${formatCurrency(reserve.totalExtraUsed, currency)}`
                : formatCurrency(0, currency)}
            </p>
          </div>
        </div>

        {reserve.totalExtraUsed > 0 && (
          <div className="mt-3 px-3 py-2 rounded-xl bg-rose-50 border border-rose-200 text-[11px] font-medium text-rose-600">
            Used <span className="font-bold">{formatCurrency(reserve.totalExtraUsed, currency)}</span> extra from{' '}
            <span className="font-bold">{reserve.daysOverLimit}</span>{' '}
            {reserve.daysOverLimit === 1 ? 'day' : 'days'} above your daily limit.
          </div>
        )}
      </div>

      {reserve.dailyBudget <= 0 ? (
        <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-xs text-center space-y-3">
          <p className="text-sm font-bold text-slate-900">Set a Daily Limit First</p>
          <p className="text-xs text-slate-500">
            Add your daily budget in Settings to track daily savings and extra usage.
          </p>
          <button
            type="button"
            onClick={() => onNavigate('profile')}
            className="px-4 py-2.5 rounded-full bg-indigo-600 text-white text-xs font-semibold inline-flex items-center gap-1.5"
          >
            Go to Settings <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      ) : (
        <>
          {/* 1-Tap Cycle-End Reserve Sweep */}
          {reserve.netReserve > 0 && priorityGoal && (
            <button
              type="button"
              onClick={handleOneTapSweep}
              disabled={sweeping}
              className="w-full py-3.5 px-4 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold shadow-md shadow-indigo-600/20 flex items-center justify-between gap-2 transition disabled:opacity-60"
            >
              <span className="flex items-center gap-2 truncate">
                <Sparkles className="w-4 h-4 shrink-0" />
                <span className="truncate">
                  Sweep {formatCurrency(reserve.netReserve, currency)} → {priorityGoal.name}
                </span>
              </span>
              <span className="px-2 py-0.5 rounded-full bg-white/20 text-[10px] font-bold shrink-0">
                1-Tap
              </span>
            </button>
          )}

          {/* Filter Pills */}
          <div className="grid grid-cols-3 gap-1.5 p-1 bg-slate-200/60 rounded-2xl">
            {[
              { id: 'all', label: 'All Days' },
              { id: 'saved', label: 'Saved' },
              { id: 'extra', label: 'Extra Used' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={`py-2 rounded-xl text-xs font-semibold transition ${
                  filter === tab.id ? 'bg-indigo-600 text-white shadow-xs' : 'text-slate-600'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Day-by-Day Breakdown */}
          <div className="bg-white rounded-3xl p-4.5 border border-slate-200/80 shadow-xs">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-sm font-bold text-slate-900">Daily Breakdown</h2>
              <span className="text-[11px] font-medium text-slate-500">
                Limit: {formatCurrency(reserve.dailyBudget, currency)}/day
              </span>
            </div>

            {filteredDays.length === 0 ? (
              <p className="text-xs text-slate-400 text-center py-6">No days match this filter.</p>
            ) : (
              <div className="divide-y divide-slate-100">
                {filteredDays.map((day) => (
                  <div key={day.date} className="py-2.5 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div
                        className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
                          day.overspent > 0
                            ? 'bg-rose-50 text-rose-600'
                            : 'bg-emerald-50 text-emerald-600'
                        }`}
                      >
                        {day.overspent > 0 ? (
                          <AlertCircle className="w-4 h-4" />
                        ) : (
                          <CheckCircle2 className="w-4 h-4" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-slate-900">
                          {day.isToday ? 'Today' : formatDateDDMMYYYY(day.date)}
                        </p>
                        <p className="text-[11px] text-slate-500">
                          Spent {formatCurrency(day.spent, currency)}
                        </p>
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      {day.saved > 0 ? (
                        <span className="px-2.5 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-bold tabular-nums">
                          +{formatCurrency(day.saved, currency)} saved
                        </span>
                      ) : day.overspent > 0 ? (
                        <span className="px-2.5 py-1 rounded-full bg-rose-50 border border-rose-200 text-rose-600 text-[11px] font-semibold tabular-nums">
                          Used {formatCurrency(day.overspent, currency)} extra
                        </span>
                      ) : (
                        <span className="text-[11px] text-slate-400 font-medium">Exact limit</span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
