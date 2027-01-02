import React, { useEffect, useMemo, useState } from 'react';
import { ArrowDownLeft, ArrowUpRight, ChevronRight, Calendar, AlertTriangle } from 'lucide-react';
import { useFinance } from '../context/FinanceContext';
import { formatCurrency, formatDateDDMMYYYY, parseLocalDate, toISODate } from '../utils/format';
import { calculateDailySavings } from '../utils/finance';
import { getCategoryIcon } from '../utils/icons';

function getBudgetBarColor(pct, remaining) {
  if (remaining < 0 || pct >= 100) return 'bg-rose-600';
  if (pct >= 75) return 'bg-amber-500';
  return 'bg-emerald-600';
}

export default function HomeDashboard({ onOpenAddTx, onNavigate }) {
  const { state, balances, smartBudget, isHydrating } = useFinance();
  const currency = state.profile.currency || 'INR';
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

  const recentTransactions = useMemo(
    () => state.transactions.slice(0, 5),
    [state.transactions]
  );

  const dailySavings = useMemo(
    () => calculateDailySavings(state.profile, state.transactions, parseLocalDate(dayKey)),
    [state.profile, state.transactions, dayKey]
  );

  const dailyPct = Math.min(100, Math.max(0, smartBudget.dailyUtilizationPct));
  const monthlyPct = Math.min(100, Math.max(0, smartBudget.monthlyUtilizationPct));

  if (isHydrating && state.transactions.length === 0 && !state.profile.onboarding_completed) {
    return (
      <div className="space-y-4">
        <div className="h-8 w-40 rounded-2xl skeleton-shimmer" />
        <div className="h-40 w-full rounded-3xl skeleton-shimmer" />
        <div className="h-32 w-full rounded-3xl skeleton-shimmer" />
        <div className="h-44 w-full rounded-3xl skeleton-shimmer" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Greeting & Cycle Pill */}
      <div className="flex items-center justify-between">
        <div>
          <p className="text-xs text-zinc-500 font-medium">Hi, {state.profile.name || 'Sayanth'}</p>
          <h1 className="text-xl font-bold text-zinc-900">Overview</h1>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('profile')}
          className="px-3 py-1.5 rounded-full bg-zinc-100 text-zinc-900 border border-zinc-200 text-[11px] font-semibold flex items-center gap-1.5 hover:bg-zinc-200/70 transition"
        >
          <Calendar className="w-3.5 h-3.5" />
          {formatDateDDMMYYYY(smartBudget.period.startISO)} –{' '}
          {formatDateDDMMYYYY(smartBudget.period.endISO)}
        </button>
      </div>

      {/* Main Balance Card */}
      <div className="rounded-3xl bg-gradient-to-br from-zinc-950 via-zinc-900 to-zinc-800 text-white p-5 shadow-lg shadow-zinc-950/20">
        <p className="text-xs font-medium text-zinc-300">Available Balance (After Goals)</p>
        <p
          className={`text-3xl font-extrabold tracking-tight tabular-nums mt-1 ${
            balances.availableBalance < 0 ? 'text-rose-200' : 'text-white'
          }`}
        >
          {formatCurrency(balances.availableBalance, currency)}
        </p>

        <div className="grid grid-cols-2 gap-3 mt-4 pt-3.5 border-t border-white/15">
          <div>
            <p className="text-[11px] text-zinc-400">Total Account</p>
            <p className="text-sm font-bold tabular-nums text-white mt-0.5">
              {formatCurrency(balances.totalAccountBalance, currency)}
            </p>
          </div>
          <div>
            <p className="text-[11px] text-zinc-400">In Goals</p>
            <p className="text-sm font-bold tabular-nums text-sky-300 mt-0.5">
              {formatCurrency(balances.totalSaved, currency)}
            </p>
          </div>
        </div>
      </div>

      {/* Friendly Quick Actions */}
      <div className="grid grid-cols-2 gap-2.5">
        <button
          type="button"
          onClick={() => onOpenAddTx('expense')}
          className="py-3 px-4 rounded-2xl bg-white border border-zinc-200/80 shadow-xs text-zinc-800 font-semibold text-xs flex items-center justify-center gap-2 hover:bg-rose-50/40 active:scale-98 transition"
        >
          <span className="w-7 h-7 rounded-full bg-rose-50 text-rose-600 flex items-center justify-center">
            <ArrowUpRight className="w-4 h-4" />
          </span>
          Add Expense
        </button>
        <button
          type="button"
          onClick={() => onOpenAddTx('income')}
          className="py-3 px-4 rounded-2xl bg-white border border-zinc-200/80 shadow-xs text-zinc-800 font-semibold text-xs flex items-center justify-center gap-2 hover:bg-emerald-50/40 active:scale-98 transition"
        >
          <span className="w-7 h-7 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <ArrowDownLeft className="w-4 h-4" />
          </span>
          Add Income
        </button>
      </div>

      {/* Today & Monthly Budget Card with Working Alert Colors */}
      <div className="bg-white rounded-3xl p-4.5 border border-zinc-200/80 shadow-xs space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-zinc-900">Budgets</h2>
          <button
            type="button"
            onClick={() => onNavigate('profile')}
            className="text-xs font-semibold text-zinc-900 hover:underline"
          >
            Edit
          </button>
        </div>

        {/* Today */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-zinc-600 flex items-center gap-1.5">
              Today
              {smartBudget.todayRemaining < 0 && (
                <span className="px-1.5 py-0.5 rounded-full bg-rose-50 text-rose-600 border border-rose-200 text-[10px] font-bold">
                  Over
                </span>
              )}
              {smartBudget.todayRemaining >= 0 && dailyPct >= 75 && (
                <span className="px-1.5 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200 text-[10px] font-bold">
                  Near limit
                </span>
              )}
            </span>
            <span className="tabular-nums text-zinc-900 font-bold">
              {formatCurrency(smartBudget.spentToday, currency)}{' '}
              <span className="font-normal text-zinc-400">
                / {formatCurrency(smartBudget.todayDailyBudget, currency)}
              </span>
            </span>
          </div>
          <div className="h-2.5 w-full bg-zinc-100 rounded-full overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-500 ${getBudgetBarColor(
                dailyPct,
                smartBudget.todayRemaining
              )}`}
              style={{ width: `${dailyPct}%` }}
            />
          </div>
          <p
            className={`text-[11px] font-semibold tabular-nums ${
              smartBudget.todayRemaining < 0
                ? 'text-rose-600'
                : dailyPct >= 75
                  ? 'text-amber-600'
                  : 'text-emerald-600'
            }`}
          >
            {smartBudget.todayRemaining >= 0
              ? `${formatCurrency(smartBudget.todayRemaining, currency)} left today`
              : `${formatCurrency(Math.abs(smartBudget.todayRemaining), currency)} over today`}
          </p>

          {(dailySavings.netReserve !== 0 || dailySavings.sweptReserve > 0) && (
            <button
              type="button"
              onClick={() => onNavigate('savings')}
              className={`mt-1 w-full px-3 py-2 rounded-xl border flex items-center justify-between text-[11px] font-semibold transition ${
                dailySavings.netReserve > 0
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-700 hover:bg-emerald-100/70'
                  : dailySavings.netReserve === 0
                    ? 'bg-sky-50 border-sky-200 text-sky-700 hover:bg-sky-100/70'
                    : 'bg-rose-50 border-rose-200 text-rose-600 hover:bg-rose-100/60'
              }`}
            >
              <span>
                {dailySavings.netReserve > 0
                  ? 'Daily Reserve (under limit)'
                  : dailySavings.netReserve === 0
                    ? 'Daily Reserve swept to goals'
                    : `Used extra from ${dailySavings.daysOverLimit}d`}
              </span>
              <span className="font-bold tabular-nums">
                {dailySavings.netReserve > 0 ? '+' : ''}
                {formatCurrency(
                  dailySavings.netReserve === 0
                    ? dailySavings.sweptReserve
                    : dailySavings.netReserve,
                  currency
                )}{' '}
                →
              </span>
            </button>
          )}
        </div>

        {/* Monthly Cycle */}
        <div className="space-y-1.5 pt-3 border-t border-zinc-100">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-zinc-600 flex items-center gap-1.5">
              Monthly ({smartBudget.period.remainingDays}d left)
              {smartBudget.monthlyRemaining < 0 && (
                <AlertTriangle className="w-3.5 h-3.5 text-rose-500" />
              )}
              {smartBudget.monthlyRemaining >= 0 && monthlyPct >= 80 && (
                <AlertTriangle className="w-3.5 h-3.5 text-amber-500" />
              )}
            </span>
            <span className="tabular-nums text-zinc-900 font-bold">
              {formatCurrency(smartBudget.monthlySpent, currency)}{' '}
              <span className="font-normal text-zinc-400">
                / {formatCurrency(smartBudget.monthlyBudget, currency)}
              </span>
            </span>
          </div>
          <div className="h-2.5 w-full bg-zinc-100 rounded-full overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-500 ${getBudgetBarColor(
                monthlyPct,
                smartBudget.monthlyRemaining
              )}`}
              style={{ width: `${monthlyPct}%` }}
            />
          </div>
          <p
            className={`text-[11px] font-semibold tabular-nums ${
              smartBudget.monthlyRemaining < 0
                ? 'text-rose-600'
                : monthlyPct >= 80
                  ? 'text-amber-600'
                  : 'text-emerald-600'
            }`}
          >
            {smartBudget.monthlyRemaining >= 0
              ? `${formatCurrency(smartBudget.monthlyRemaining, currency)} left this cycle`
              : `${formatCurrency(Math.abs(smartBudget.monthlyRemaining), currency)} over cycle`}
          </p>
        </div>
      </div>

      {/* Recent Activity */}
      <div className="bg-white rounded-3xl p-4.5 border border-zinc-200/80 shadow-xs">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-sm font-bold text-zinc-900">Recent Activity</h2>
          <button
            type="button"
            onClick={() => onNavigate('transactions')}
            className="text-xs font-semibold text-zinc-900 flex items-center gap-0.5 hover:underline"
          >
            All <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {recentTransactions.length === 0 ? (
          <p className="text-xs text-zinc-400 text-center py-6">
            No transactions yet. Tap + to add one.
          </p>
        ) : (
          <div className="divide-y divide-zinc-100">
            {recentTransactions.map((tx) => {
              const Icon = getCategoryIcon(tx.category);
              const isIncome = tx.type === 'income' || tx.type === 'savings_withdrawal';
              return (
                <div key={tx.id} className="py-2.5 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                        isIncome
                          ? 'bg-emerald-50 text-emerald-600'
                          : tx.type === 'savings_transfer'
                            ? 'bg-sky-50 text-sky-600'
                            : 'bg-rose-50 text-rose-600'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-zinc-800 truncate">
                        {tx.description}
                      </p>
                      <p className="text-[11px] text-zinc-400">
                        {tx.category} • {formatDateDDMMYYYY(tx.date)}
                      </p>
                    </div>
                  </div>
                  <p
                    className={`text-xs font-bold tabular-nums shrink-0 ${
                      isIncome
                        ? 'text-emerald-600'
                        : tx.type === 'savings_transfer'
                          ? 'text-sky-600'
                          : 'text-rose-600'
                    }`}
                  >
                    {isIncome ? '+' : '-'}
                    {formatCurrency(tx.amount, currency)}
                  </p>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
