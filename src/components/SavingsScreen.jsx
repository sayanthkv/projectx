import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { PiggyBank, CheckCircle2, AlertCircle, Calendar, ArrowRight, Sparkles, X, Clock } from 'lucide-react';
import { useFinance } from '../context/FinanceContext';
import { formatCurrency, formatDateDDMMYYYY, parseLocalDate, toISODate } from '../utils/format';
import { calculateDailySavings, sortGoalsByPriority } from '../utils/finance';
import { useModalBackHandler } from '../utils/backNavigation';

export default function SavingsScreen({ onNavigate }) {
  const { state, contributeToGoal } = useFinance();
  const currency = state.profile.currency || 'INR';
  const [filter, setFilter] = useState('all'); // 'all' | 'saved' | 'extra'
  const [sweeping, setSweeping] = useState(false);
  const [splitSweepModal, setSplitSweepModal] = useState(null); // { primaryGoal, fillAmt, leftover, otherGoals }
  const [dayKey, setDayKey] = useState(() => toISODate(new Date()));

  useEffect(() => {
    const syncDay = () => {
      const nowKey = toISODate(new Date());
      setDayKey((prev) => (prev === nowKey ? prev : nowKey));
    };
    const timer = setInterval(syncDay, 30000);
    window.addEventListener('focus', syncDay);
    return () => {
      clearInterval(timer);
      window.removeEventListener('focus', syncDay);
    };
  }, []);

  useModalBackHandler(Boolean(splitSweepModal), () => {
    if (!sweeping) setSplitSweepModal(null);
  });

  const reserve = useMemo(
    () => calculateDailySavings(state.profile, state.transactions, parseLocalDate(dayKey)),
    [state.profile, state.transactions, dayKey]
  );

  const orderedGoals = useMemo(
    () => sortGoalsByPriority(state.savings_goals),
    [state.savings_goals]
  );

  const priorityGoal = useMemo(
    () =>
      orderedGoals.find(
        (g) => (Number(g.target_amount) || 0) - (Number(g.current_amount) || 0) > 0
      ) || null,
    [orderedGoals]
  );

  const priorityGoalRemaining = priorityGoal
    ? Math.max(
        0,
        Math.round(
          ((Number(priorityGoal.target_amount) || 0) -
            (Number(priorityGoal.current_amount) || 0) +
            Number.EPSILON) *
            100
        ) / 100
      )
    : 0;

  const otherIncompleteGoals = useMemo(() => {
    if (!priorityGoal) return [];
    return orderedGoals.filter(
      (g) =>
        g.id !== priorityGoal.id &&
        (Number(g.target_amount) || 0) - (Number(g.current_amount) || 0) > 0
    );
  }, [orderedGoals, priorityGoal]);

  const filteredDays = useMemo(() => {
    if (filter === 'saved') return reserve.days.filter((d) => !d.isToday && d.saved > 0);
    if (filter === 'extra') return reserve.days.filter((d) => d.overspent > 0);
    return reserve.days;
  }, [reserve.days, filter]);

  async function handleOneTapSweep() {
    if (!priorityGoal || priorityGoalRemaining <= 0 || reserve.netReserve <= 0 || sweeping) return;

    // If sweep exceeds what priority goal needs AND other incomplete goals exist, ask where the rest goes
    if (reserve.netReserve > priorityGoalRemaining && otherIncompleteGoals.length > 0) {
      setSplitSweepModal({
        primaryGoal: priorityGoal,
        fillAmt: priorityGoalRemaining,
        leftover: Math.round((reserve.netReserve - priorityGoalRemaining + Number.EPSILON) * 100) / 100,
        otherGoals: otherIncompleteGoals,
      });
      return;
    }

    // Never exceed goal limit; any leftover stays in Daily Reserve
    const sweepAmt = Math.min(reserve.netReserve, priorityGoalRemaining);
    setSweeping(true);
    try {
      await contributeToGoal(
        priorityGoal.id,
        sweepAmt,
        'deposit',
        '1-tap Daily Reserve sweep'
      );
    } finally {
      setSweeping(false);
    }
  }

  async function handleConfirmSplitSweep(restGoalId) {
    if (!splitSweepModal || sweeping) return;
    setSweeping(true);
    try {
      await contributeToGoal(
        splitSweepModal.primaryGoal.id,
        splitSweepModal.fillAmt,
        'deposit',
        'Daily Reserve sweep (goal completed)'
      );
      if (restGoalId && restGoalId !== 'keep_in_reserve') {
        const target = splitSweepModal.otherGoals.find((g) => g.id === restGoalId);
        const targetRem = target
          ? Math.max(
              0,
              Math.round(
                ((Number(target.target_amount) || 0) -
                  (Number(target.current_amount) || 0) +
                  Number.EPSILON) *
                  100
              ) / 100
            )
          : splitSweepModal.leftover;
        const overflowAmt = Math.min(splitSweepModal.leftover, targetRem);
        if (overflowAmt > 0) {
          await contributeToGoal(
            restGoalId,
            overflowAmt,
            'deposit',
            'Daily Reserve sweep (overflow)'
          );
        }
      }
      setSplitSweepModal(null);
    } finally {
      setSweeping(false);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-zinc-900">Daily Reserve</h1>
          <p className="text-xs text-zinc-500">
            Saved under daily limit vs. extra used
          </p>
        </div>
        <span className="px-2.5 py-1 rounded-full bg-zinc-100 text-zinc-700 border border-zinc-200 text-[11px] font-semibold flex items-center gap-1">
          <Calendar className="w-3 h-3" />
          {reserve.daysUnderLimit}/{reserve.completedDaysCount}d under
        </span>
      </div>

      {/* Net Daily Reserve Card */}
      <div className="rounded-3xl bg-white p-5 border border-zinc-200/80 shadow-xs">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-zinc-500">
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
            reserve.netReserve < 0 ? 'text-rose-600' : 'text-zinc-900'
          }`}
        >
          {formatCurrency(reserve.netReserve, currency)}
        </p>

        <div className="grid grid-cols-2 gap-3 mt-4 pt-3.5 border-t border-zinc-100">
          <div>
            <p className="text-[11px] text-zinc-500">
              Saved ({reserve.daysUnderLimit} {reserve.daysUnderLimit === 1 ? 'day' : 'days'})
            </p>
            <p className="text-sm font-bold tabular-nums text-emerald-600 mt-0.5">
              +{formatCurrency(reserve.totalSaved, currency)}
            </p>
          </div>
          <div>
            <p className="text-[11px] text-zinc-500">
              Used extra ({reserve.daysOverLimit} {reserve.daysOverLimit === 1 ? 'day' : 'days'})
            </p>
            <p
              className={`text-sm font-bold tabular-nums mt-0.5 ${
                reserve.totalExtraUsed > 0 ? 'text-rose-600' : 'text-zinc-700'
              }`}
            >
              {reserve.totalExtraUsed > 0
                ? `-${formatCurrency(reserve.totalExtraUsed, currency)}`
                : formatCurrency(0, currency)}
            </p>
          </div>
        </div>

        {reserve.todayPendingReserve > 0 && (
          <div className="mt-3 px-3 py-2 rounded-xl bg-[#F5F5F7] border border-zinc-200 text-[11px] font-medium text-zinc-600 flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5 text-zinc-500 shrink-0" />
            <span>
              Today&apos;s{' '}
              <span className="font-bold text-zinc-900">
                {formatCurrency(reserve.todayPendingReserve, currency)}
              </span>{' '}
              leftover moves to Reserve tomorrow (after 11:59 PM).
            </span>
          </div>
        )}

        {reserve.sweptReserve > 0 && (
          <div className="mt-3 px-3 py-2 rounded-xl bg-sky-50 border border-sky-200 text-[11px] font-medium text-sky-700 flex items-center justify-between">
            <span>Already swept to goals this cycle</span>
            <span className="font-bold tabular-nums">-{formatCurrency(reserve.sweptReserve, currency)}</span>
          </div>
        )}

        {reserve.totalExtraUsed > 0 && (
          <div className="mt-3 px-3 py-2 rounded-xl bg-rose-50 border border-rose-200 text-[11px] font-medium text-rose-600">
            Used <span className="font-bold">{formatCurrency(reserve.totalExtraUsed, currency)}</span> extra from{' '}
            <span className="font-bold">{reserve.daysOverLimit}</span>{' '}
            {reserve.daysOverLimit === 1 ? 'day' : 'days'} above your daily limit.
          </div>
        )}
      </div>

      {reserve.dailyBudget <= 0 ? (
        <div className="bg-white rounded-3xl p-6 border border-zinc-200/80 shadow-xs text-center space-y-3">
          <p className="text-sm font-bold text-zinc-900">Set a Daily Limit First</p>
          <p className="text-xs text-zinc-500">
            Add your daily budget in Settings to track daily savings and extra usage.
          </p>
          <button
            type="button"
            onClick={() => onNavigate('profile')}
            className="px-4 py-2.5 rounded-full bg-zinc-950 text-white text-xs font-semibold inline-flex items-center gap-1.5"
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
              className="w-full py-3.5 px-4 rounded-2xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold shadow-md shadow-sky-600/20 flex items-center justify-between gap-2 transition disabled:opacity-60"
            >
              <span className="flex items-center gap-2 truncate">
                <Sparkles className="w-4 h-4 shrink-0" />
                <span className="truncate">
                  Sweep{' '}
                  {formatCurrency(
                    reserve.netReserve > priorityGoalRemaining && otherIncompleteGoals.length === 0
                      ? priorityGoalRemaining
                      : reserve.netReserve,
                    currency
                  )}{' '}
                  → {priorityGoal.name}
                </span>
              </span>
              <span className="px-2 py-0.5 rounded-full bg-white/20 text-[10px] font-bold shrink-0">
                1-Tap
              </span>
            </button>
          )}
          {reserve.netReserve > 0 && !priorityGoal && orderedGoals.length > 0 && (
            <div className="px-3.5 py-2.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs font-medium text-emerald-700">
              All goals are at 100% of their limits. Create a new goal to sweep your remaining{' '}
              <span className="font-bold">{formatCurrency(reserve.netReserve, currency)}</span>.
            </div>
          )}

          {/* Filter Pills */}
          <div className="grid grid-cols-3 gap-1.5 p-1 bg-zinc-200/60 rounded-2xl">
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
                  filter === tab.id ? 'bg-zinc-950 text-white shadow-xs' : 'text-zinc-600'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Day-by-Day Breakdown */}
          <div className="bg-white rounded-3xl p-4.5 border border-zinc-200/80 shadow-xs">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-sm font-bold text-zinc-900">Daily Breakdown</h2>
              <span className="text-[11px] font-medium text-zinc-500">
                Limit: {formatCurrency(reserve.dailyBudget, currency)}/day
              </span>
            </div>

            {filteredDays.length === 0 ? (
              <p className="text-xs text-zinc-400 text-center py-6">No days match this filter.</p>
            ) : (
              <div className="divide-y divide-zinc-100">
                {filteredDays.map((day) => (
                  <div key={day.date} className="py-2.5 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div
                        className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
                          day.overspent > 0
                            ? 'bg-rose-50 text-rose-600'
                            : day.isToday
                              ? 'bg-zinc-100 text-zinc-600'
                              : 'bg-emerald-50 text-emerald-600'
                        }`}
                      >
                        {day.overspent > 0 ? (
                          <AlertCircle className="w-4 h-4" />
                        ) : day.isToday ? (
                          <Clock className="w-4 h-4" />
                        ) : (
                          <CheckCircle2 className="w-4 h-4" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-zinc-900">
                          {day.isToday ? 'Today' : formatDateDDMMYYYY(day.date)}
                        </p>
                        <p className="text-[11px] text-zinc-500">
                          Spent {formatCurrency(day.spent, currency)}
                        </p>
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      {day.overspent > 0 ? (
                        <span className="px-2.5 py-1 rounded-full bg-rose-50 border border-rose-200 text-rose-600 text-[11px] font-semibold tabular-nums">
                          Used {formatCurrency(day.overspent, currency)} extra
                        </span>
                      ) : day.isToday ? (
                        <span className="px-2.5 py-1 rounded-full bg-zinc-100 border border-zinc-200 text-zinc-600 text-[11px] font-semibold tabular-nums">
                          {day.saved > 0
                            ? `${formatCurrency(day.saved, currency)} left • after 11:59 PM`
                            : 'Limit reached today'}
                        </span>
                      ) : day.saved > 0 ? (
                        <span className="px-2.5 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-bold tabular-nums">
                          +{formatCurrency(day.saved, currency)} saved
                        </span>
                      ) : (
                        <span className="text-[11px] text-zinc-400 font-medium">Exact limit</span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </>
      )}

      {/* Split Sweep Overflow Modal */}
      {splitSweepModal &&
        createPortal(
          <div
            onClick={(e) => {
              if (e.target === e.currentTarget && !sweeping) setSplitSweepModal(null);
            }}
            className="fixed inset-0 z-50 bg-zinc-950/35 backdrop-blur-xs flex items-end sm:items-center justify-center"
          >
            <div className="bg-white w-full max-w-md rounded-t-3xl sm:rounded-3xl p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] space-y-4 shadow-2xl animate-fade-up">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="text-base font-bold text-zinc-900">
                    Goal Completed — Split Rest?
                  </h3>
                  <p className="text-xs text-zinc-600 mt-1 leading-relaxed">
                    <span className="font-bold text-zinc-900">
                      {splitSweepModal.primaryGoal.name}
                    </span>{' '}
                    only needs{' '}
                    <span className="font-bold text-emerald-600">
                      {formatCurrency(splitSweepModal.fillAmt, currency)}
                    </span>{' '}
                    to reach 100%. Choose where to put the remaining{' '}
                    <span className="font-bold text-sky-600">
                      {formatCurrency(splitSweepModal.leftover, currency)}
                    </span>
                    :
                  </p>
                </div>
                <button
                  type="button"
                  disabled={sweeping}
                  onClick={() => setSplitSweepModal(null)}
                  className="w-8 h-8 rounded-full bg-zinc-100 flex items-center justify-center text-zinc-500 hover:bg-zinc-200 shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="space-y-2 max-h-56 overflow-y-auto">
                {splitSweepModal.otherGoals.map((g) => {
                  const rem = Math.max(0, Number(g.target_amount) - Number(g.current_amount));
                  const assignAmt = Math.min(splitSweepModal.leftover, rem);
                  return (
                    <button
                      key={g.id}
                      type="button"
                      disabled={sweeping}
                      onClick={() => handleConfirmSplitSweep(g.id)}
                      className="w-full p-3 rounded-2xl bg-[#F5F5F7] hover:bg-sky-50 border border-zinc-200 hover:border-sky-300 flex items-center justify-between text-left transition"
                    >
                      <div>
                        <p className="text-xs font-bold text-zinc-900">{g.name}</p>
                        <p className="text-[11px] text-zinc-500">
                          Needs {formatCurrency(rem, currency)}
                        </p>
                      </div>
                      <span className="px-2.5 py-1 rounded-full bg-sky-600 text-white text-[11px] font-semibold">
                        +{formatCurrency(assignAmt, currency)}
                      </span>
                    </button>
                  );
                })}

                <button
                  type="button"
                  disabled={sweeping}
                  onClick={() => handleConfirmSplitSweep('keep_in_reserve')}
                  className="w-full p-3 rounded-2xl bg-zinc-950 text-white text-xs font-semibold text-center"
                >
                  Only fill {splitSweepModal.primaryGoal.name} (keep{' '}
                  {formatCurrency(splitSweepModal.leftover, currency)} in Reserve)
                </button>
              </div>

              <button
                type="button"
                disabled={sweeping}
                onClick={() => setSplitSweepModal(null)}
                className="w-full py-2.5 rounded-xl bg-zinc-100 text-zinc-700 text-xs font-semibold"
              >
                Cancel
              </button>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
