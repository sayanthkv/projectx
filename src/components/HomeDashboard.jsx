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
      {/* Greeting & Cycle Pill */}
      <div className="flex items-center justify-between">
        <div>
          <p className="text-xs text-gray-500 font-medium">Hi, {state.profile.name || 'Sayanth'}</p>
          <h1 className="text-xl font-bold text-gray-800">Overview</h1>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('profile')}
          className="px-3 py-1.5 rounded-full bg-[#EEF6F5] text-[#2C6E6B] border border-[#2C6E6B]/20 text-[11px] font-semibold flex items-center gap-1.5"
        >
          <Calendar className="w-3.5 h-3.5" />
          {formatDateDDMMYYYY(smartBudget.period.startISO)} –{' '}
          {formatDateDDMMYYYY(smartBudget.period.endISO)}
        </button>
      </div>

      {/* Main Balance Card */}
      <div className="rounded-3xl bg-gradient-to-br from-[#EEF6F5] via-white to-[#F8F9FB] p-5 border border-[#2C6E6B]/20 shadow-xs">
        <p className="text-xs font-semibold text-[#2C6E6B]">Available Balance (After Goals)</p>
        <p
          className={`text-3xl font-extrabold tracking-tight tabular-nums mt-1 ${
            balances.availableBalance < 0 ? 'text-[#C53030]' : 'text-gray-800'
          }`}
        >
          {formatCurrency(balances.availableBalance, currency)}
        </p>

        <div className="grid grid-cols-2 gap-3 mt-4 pt-3.5 border-t border-[#2C6E6B]/15">
          <div>
            <p className="text-[11px] text-gray-500">Total Account</p>
            <p className="text-sm font-bold tabular-nums text-gray-800 mt-0.5">
              {formatCurrency(balances.totalAccountBalance, currency)}
            </p>
          </div>
          <div>
            <p className="text-[11px] text-gray-500">In Goals</p>
            <p className="text-sm font-bold tabular-nums text-[#2C6E6B] mt-0.5">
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
          className="py-3 px-4 rounded-2xl bg-white border border-gray-200/80 shadow-2xs text-gray-800 font-semibold text-xs flex items-center justify-center gap-2 hover:bg-[#FDF2F2]/60 active:scale-98 transition"
        >
          <span className="w-7 h-7 rounded-full bg-[#FDF2F2] text-[#C53030] flex items-center justify-center">
            <ArrowUpRight className="w-4 h-4" />
          </span>
          Add Expense
        </button>
        <button
          type="button"
          onClick={() => onOpenAddTx('income')}
          className="py-3 px-4 rounded-2xl bg-white border border-gray-200/80 shadow-2xs text-gray-800 font-semibold text-xs flex items-center justify-center gap-2 hover:bg-[#F0F7F4]/60 active:scale-98 transition"
        >
          <span className="w-7 h-7 rounded-full bg-[#F0F7F4] text-[#2F855A] flex items-center justify-center">
            <ArrowDownLeft className="w-4 h-4" />
          </span>
          Add Income
        </button>
      </div>

      {/* Today & Monthly Budget Card */}
      <div className="bg-white rounded-3xl p-4.5 border border-gray-200/80 shadow-xs space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-gray-800">Budgets</h2>
          <button
            type="button"
            onClick={() => onNavigate('profile')}
            className="text-xs font-semibold text-[#2C6E6B]"
          >
            Edit
          </button>
        </div>

        {/* Today */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-gray-600">Today</span>
            <span className="tabular-nums text-gray-800 font-bold">
              {formatCurrency(smartBudget.spentToday, currency)}{' '}
              <span className="font-normal text-gray-400">
                / {formatCurrency(smartBudget.todayDailyBudget, currency)}
              </span>
            </span>
          </div>
          <div className="h-2.5 w-full bg-gray-100 rounded-full overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-500 ${
                smartBudget.todayRemaining < 0 ? 'bg-[#FDF2F2]0' : 'bg-[#4A908C]'
              }`}
              style={{ width: `${dailyPct}%` }}
            />
          </div>
          <p
            className={`text-[11px] font-medium tabular-nums ${
              smartBudget.todayRemaining >= 0 ? 'text-[#2F855A]' : 'text-[#C53030]'
            }`}
          >
            {smartBudget.todayRemaining >= 0
              ? `${formatCurrency(smartBudget.todayRemaining, currency)} left today`
              : `${formatCurrency(smartBudget.todayRemaining, currency)} over today`}
          </p>

          {dailySavings.netReserve !== 0 && (
            <button
              type="button"
              onClick={() => onNavigate('savings')}
              className={`mt-1 w-full px-3 py-2 rounded-xl flex items-center justify-between text-[11px] font-semibold transition ${
                dailySavings.netReserve >= 0
                  ? 'bg-[#F0F7F4] hover:bg-[#F0F7F4] text-[#2F855A]'
                  : 'bg-[#FDF2F2] hover:bg-[#FDF2F2] text-[#C53030]'
              }`}
            >
              <span>
                {dailySavings.netReserve >= 0
                  ? 'Daily Reserve (under limit)'
                  : `Used extra from ${dailySavings.daysOverLimit}d`}
              </span>
              <span className="font-bold tabular-nums">
                {dailySavings.netReserve >= 0 ? '+' : ''}
                {formatCurrency(dailySavings.netReserve, currency)} →
              </span>
            </button>
          )}
        </div>

        {/* Monthly Cycle */}
        <div className="space-y-1.5 pt-3 border-t border-gray-100">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-gray-600">
              Monthly ({smartBudget.period.remainingDays}d left)
            </span>
            <span className="tabular-nums text-gray-800 font-bold">
              {formatCurrency(smartBudget.monthlySpent, currency)}{' '}
              <span className="font-normal text-gray-400">
                / {formatCurrency(smartBudget.monthlyBudget, currency)}
              </span>
            </span>
          </div>
          <div className="h-2.5 w-full bg-gray-100 rounded-full overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-500 ${
                smartBudget.monthlyRemaining < 0 ? 'bg-[#FDF2F2]0' : 'bg-[#2C6E6B]'
              }`}
              style={{ width: `${monthlyPct}%` }}
            />
          </div>
          <p
            className={`text-[11px] font-medium tabular-nums ${
              smartBudget.monthlyRemaining >= 0 ? 'text-[#2F855A]' : 'text-[#C53030]'
            }`}
          >
            {smartBudget.monthlyRemaining >= 0
              ? `${formatCurrency(smartBudget.monthlyRemaining, currency)} left this cycle`
              : `${formatCurrency(smartBudget.monthlyRemaining, currency)} over cycle`}
          </p>
        </div>
      </div>

      {/* Recent Activity */}
      <div className="bg-white rounded-3xl p-4.5 border border-gray-200/80 shadow-xs">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-sm font-bold text-gray-800">Recent Activity</h2>
          <button
            type="button"
            onClick={() => onNavigate('transactions')}
            className="text-xs font-semibold text-[#2C6E6B] flex items-center gap-0.5"
          >
            All <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {recentTransactions.length === 0 ? (
          <p className="text-xs text-gray-400 text-center py-6">
            No transactions yet. Tap + to add one.
          </p>
        ) : (
          <div className="divide-y divide-gray-100">
            {recentTransactions.map((tx) => {
              const Icon = getCategoryIcon(tx.category);
              const isIncome = tx.type === 'income' || tx.type === 'savings_withdrawal';
              return (
                <div key={tx.id} className="py-2.5 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                        isIncome
                          ? 'bg-[#F0F7F4] text-[#2F855A]'
                          : tx.type === 'savings_transfer'
                            ? 'bg-[#EEF6F5] text-[#2C6E6B]'
                            : 'bg-gray-100 text-gray-600'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-gray-800 truncate">
                        {tx.description}
                      </p>
                      <p className="text-[11px] text-gray-400">
                        {tx.category} • {formatDateDDMMYYYY(tx.date)}
                      </p>
                    </div>
                  </div>
                  <p
                    className={`text-xs font-bold tabular-nums shrink-0 ${
                      isIncome ? 'text-[#2F855A]' : 'text-gray-800'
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
