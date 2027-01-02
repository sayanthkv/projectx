import React, { useMemo } from 'react';
import { ArrowDownLeft, ArrowUpRight, ChevronRight, Calendar } from 'lucide-react';
import { useFinance } from '../context/FinanceContext';
import { formatCurrency, formatDateDDMMYYYY } from '../utils/format';
import { calculateDailySavings } from '../utils/finance';
import { getCategoryIcon } from '../utils/icons';

export default function HomeDashboard({ onOpenAddTx, onNavigate }) {
  const { state, balances, smartBudget, isHydrating } = useFinance();
  const currency = state.profile.currency || 'INR';

  const recentTransactions = useMemo(
    () => state.transactions.slice(0, 5),
    [state.transactions]
  );

  const dailySavings = useMemo(
    () => calculateDailySavings(state.profile, state.transactions, new Date()),
    [state.profile, state.transactions]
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
      {/* Simple Header */}
      <div className="flex items-center justify-between">
        <div>
          <p className="text-xs text-[#5EA3A3] font-medium">Hi, {state.profile.name || 'Sayanth'}</p>
          <h1 className="text-xl font-bold text-[#0F1F2B]">Overview</h1>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('profile')}
          className="px-3 py-1.5 rounded-full bg-[#D9F1EF] text-[#1F4D5A] text-[11px] font-semibold flex items-center gap-1.5"
        >
          <Calendar className="w-3.5 h-3.5" />
          {formatDateDDMMYYYY(smartBudget.period.startISO)} –{' '}
          {formatDateDDMMYYYY(smartBudget.period.endISO)}
        </button>
      </div>

      {/* Main Balance Card */}
      <div className="rounded-3xl bg-gradient-to-br from-[#D9F1EF] via-[#F4FBFA] to-white p-5 border border-[#5EA3A3]/30 shadow-xs">
        <p className="text-xs font-semibold text-[#1F4D5A]">Available Balance (After Goals)</p>
        <p
          className={`text-3xl font-extrabold tracking-tight tabular-nums mt-1 ${
            balances.availableBalance < 0 ? 'text-rose-600' : 'text-[#0F1F2B]'
          }`}
        >
          {formatCurrency(balances.availableBalance, currency)}
        </p>

        <div className="grid grid-cols-2 gap-3 mt-4 pt-3.5 border-t border-[#5EA3A3]/25">
          <div>
            <p className="text-[11px] text-[#1F4D5A]/80">Total Account</p>
            <p className="text-sm font-bold tabular-nums text-[#0F1F2B] mt-0.5">
              {formatCurrency(balances.totalAccountBalance, currency)}
            </p>
          </div>
          <div>
            <p className="text-[11px] text-[#1F4D5A]/80">In Goals</p>
            <p className="text-sm font-bold tabular-nums text-[#1F4D5A] mt-0.5">
              {formatCurrency(balances.totalSaved, currency)}
            </p>
          </div>
        </div>
      </div>

      {/* Simple 2-Button Quick Actions */}
      <div className="grid grid-cols-2 gap-2.5">
        <button
          type="button"
          onClick={() => onOpenAddTx('expense')}
          className="py-3 px-4 rounded-2xl bg-white border border-[#D9F1EF] text-[#0F1F2B] font-semibold text-xs flex items-center justify-center gap-2 hover:bg-[#D9F1EF]/40 active:scale-98 transition"
        >
          <span className="w-7 h-7 rounded-full bg-rose-50 text-rose-600 flex items-center justify-center">
            <ArrowUpRight className="w-4 h-4" />
          </span>
          Add Expense
        </button>
        <button
          type="button"
          onClick={() => onOpenAddTx('income')}
          className="py-3 px-4 rounded-2xl bg-white border border-[#D9F1EF] text-[#0F1F2B] font-semibold text-xs flex items-center justify-center gap-2 hover:bg-[#D9F1EF]/40 active:scale-98 transition"
        >
          <span className="w-7 h-7 rounded-full bg-[#D9F1EF] text-[#1F4D5A] flex items-center justify-center">
            <ArrowDownLeft className="w-4 h-4" />
          </span>
          Add Income
        </button>
      </div>

      {/* Simple Today & Monthly Budget Card */}
      <div className="bg-white rounded-3xl p-4.5 border border-[#D9F1EF] space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-[#0F1F2B]">Budgets</h2>
          <button
            type="button"
            onClick={() => onNavigate('profile')}
            className="text-xs font-semibold text-[#1F4D5A]"
          >
            Edit
          </button>
        </div>

        {/* Today */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-[#1F4D5A]">Today</span>
            <span className="tabular-nums text-[#0F1F2B] font-bold">
              {formatCurrency(smartBudget.spentToday, currency)}{' '}
              <span className="font-normal text-[#5EA3A3]">
                / {formatCurrency(smartBudget.todayDailyBudget, currency)}
              </span>
            </span>
          </div>
          <div className="h-2 w-full bg-[#D9F1EF]/60 rounded-full overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-500 ${
                smartBudget.todayRemaining < 0 ? 'bg-rose-500' : 'bg-[#5EA3A3]'
              }`}
              style={{ width: `${dailyPct}%` }}
            />
          </div>
          <p
            className={`text-[11px] font-medium tabular-nums ${
              smartBudget.todayRemaining >= 0 ? 'text-[#5EA3A3]' : 'text-rose-600'
            }`}
          >
            {smartBudget.todayRemaining >= 0
              ? `${formatCurrency(smartBudget.todayRemaining, currency)} left today`
              : `${formatCurrency(smartBudget.todayRemaining, currency)} over today`}
          </p>
          {dailySavings.totalSaved > 0 && (
            <button
              type="button"
              onClick={() => onNavigate('savings')}
              className="mt-1 w-full px-3 py-2 rounded-xl bg-[#D9F1EF]/60 hover:bg-[#D9F1EF] flex items-center justify-between text-[11px] font-semibold text-[#1F4D5A] transition"
            >
              <span>Saved from daily limit (this cycle)</span>
              <span className="font-bold text-[#0F1F2B] tabular-nums">
                +{formatCurrency(dailySavings.totalSaved, currency)} →
              </span>
            </button>
          )}
        </div>

        {/* Monthly Cycle */}
        <div className="space-y-1.5 pt-3 border-t border-[#D9F1EF]/70">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-[#1F4D5A]">
              Monthly ({smartBudget.period.remainingDays}d left)
            </span>
            <span className="tabular-nums text-[#0F1F2B] font-bold">
              {formatCurrency(smartBudget.monthlySpent, currency)}{' '}
              <span className="font-normal text-[#5EA3A3]">
                / {formatCurrency(smartBudget.monthlyBudget, currency)}
              </span>
            </span>
          </div>
          <div className="h-2 w-full bg-[#D9F1EF]/60 rounded-full overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-500 ${
                smartBudget.monthlyRemaining < 0 ? 'bg-rose-500' : 'bg-[#1F4D5A]'
              }`}
              style={{ width: `${monthlyPct}%` }}
            />
          </div>
          <p
            className={`text-[11px] font-medium tabular-nums ${
              smartBudget.monthlyRemaining >= 0 ? 'text-[#5EA3A3]' : 'text-rose-600'
            }`}
          >
            {smartBudget.monthlyRemaining >= 0
              ? `${formatCurrency(smartBudget.monthlyRemaining, currency)} left this cycle`
              : `${formatCurrency(smartBudget.monthlyRemaining, currency)} over cycle`}
          </p>
        </div>
      </div>

      {/* Recent Activity */}
      <div className="bg-white rounded-3xl p-4.5 border border-[#D9F1EF]">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-sm font-bold text-[#0F1F2B]">Recent Activity</h2>
          <button
            type="button"
            onClick={() => onNavigate('transactions')}
            className="text-xs font-semibold text-[#1F4D5A] flex items-center gap-0.5"
          >
            All <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {recentTransactions.length === 0 ? (
          <p className="text-xs text-[#5EA3A3] text-center py-6">
            No transactions yet. Tap + to add one.
          </p>
        ) : (
          <div className="divide-y divide-[#D9F1EF]/70">
            {recentTransactions.map((tx) => {
              const Icon = getCategoryIcon(tx.category);
              const isPositive = tx.type === 'income' || tx.type === 'savings_withdrawal';
              return (
                <div key={tx.id} className="py-2.5 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-9 h-9 rounded-xl bg-[#D9F1EF]/70 text-[#1F4D5A] flex items-center justify-center shrink-0">
                      <Icon className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-[#0F1F2B] truncate">
                        {tx.description}
                      </p>
                      <p className="text-[11px] text-[#5EA3A3]">
                        {tx.category} • {formatDateDDMMYYYY(tx.date)}
                      </p>
                    </div>
                  </div>
                  <p
                    className={`text-xs font-bold tabular-nums shrink-0 ${
                      isPositive ? 'text-[#1F4D5A]' : 'text-[#0F1F2B]'
                    }`}
                  >
                    {isPositive ? '+' : '-'}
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
