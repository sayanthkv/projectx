import React, { useMemo } from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  PiggyBank,
  BarChart3,
  Sparkles,
  ChevronRight,
  TrendingUp,
  TrendingDown,
  Calendar,
  RotateCw,
} from 'lucide-react';
import { useFinance } from '../context/FinanceContext';
import { formatCurrency, formatDateDDMMYYYY } from '../utils/format';
import { getCategoryIcon } from '../utils/icons';
import { generateSmartInsights } from '../utils/insights';

export default function HomeDashboard({ onOpenAddTx, onNavigate }) {
  const { state, balances, smartBudget, categoryBudgets, isHydrating } = useFinance();
  const [heroFlipped, setHeroFlipped] = React.useState(false);
  const currency = state.profile.currency || 'INR';

  const recentTransactions = useMemo(
    () => state.transactions.slice(0, 5),
    [state.transactions]
  );

  const insights = useMemo(
    () =>
      generateSmartInsights({
        profile: state.profile,
        transactions: state.transactions,
        budgetCategories: state.budget_categories,
        savingsGoals: state.savings_goals,
        noSpendDays: state.no_spend_days,
      }),
    [state]
  );

  const dailyPct = Math.min(100, Math.max(0, smartBudget.dailyUtilizationPct));
  const monthlyPct = Math.min(100, Math.max(0, smartBudget.monthlyUtilizationPct));

  if (isHydrating && state.transactions.length === 0 && !state.profile.onboarding_completed) {
    return (
      <div className="space-y-4">
        <div className="h-10 w-44 rounded-2xl skeleton-shimmer" />
        <div className="h-40 w-full rounded-3xl skeleton-shimmer" />
        <div className="grid grid-cols-4 gap-2">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-20 rounded-2xl skeleton-shimmer" />
          ))}
        </div>
        <div className="h-36 w-full rounded-3xl skeleton-shimmer" />
        <div className="h-36 w-full rounded-3xl skeleton-shimmer" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Greeting */}
      <div className="flex items-center justify-between">
        <div>
          <p className="text-xs text-slate-500 font-medium">Welcome back,</p>
          <h1 className="text-xl font-bold text-orange-900">
            {state.profile.name || 'Friend'}
          </h1>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('budgets')}
          className="text-right px-2.5 py-1.5 rounded-xl bg-[#FFFDFB] border border-slate-200/80 hover:bg-slate-50 transition"
        >
          <p className="text-[10px] text-slate-400 font-medium flex items-center justify-end gap-1">
            <Calendar className="w-3 h-3 text-orange-600" /> Budget Cycle
          </p>
          <p className="text-[11px] font-semibold text-slate-700">
            {formatDateDDMMYYYY(smartBudget.period.startISO)} –{' '}
            {formatDateDDMMYYYY(smartBudget.period.endISO)}
          </p>
        </button>
      </div>

      {/* 3D Flip Hero Balance Card */}
      <div className="perspective-1000">
        <div
          className={`relative transition-transform duration-500 preserve-3d ${
            heroFlipped ? 'rotate-y-180' : ''
          }`}
        >
          {/* Front Face */}
          <div className="backface-hidden rounded-3xl bg-gradient-to-br from-orange-50 via-white to-amber-50 text-orange-900 p-5 border border-orange-200/70 shadow-sm shadow-orange-900/5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-orange-700">
                Available Balance (After Goals)
              </span>
              <div className="flex items-center gap-1.5">
                <span className="px-2.5 py-0.5 rounded-full bg-orange-100/80 text-[11px] font-bold text-orange-800">
                  {currency}
                </span>
                <button
                  type="button"
                  onClick={() => setHeroFlipped(true)}
                  className="p-1.5 rounded-full bg-[#FFFDFB]/90 border border-orange-200/70 text-orange-700 hover:bg-orange-50 transition"
                  aria-label="Flip balance card"
                >
                  <RotateCw className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
            <p
              className={`text-2xl sm:text-3xl font-extrabold tracking-tight tabular-nums mt-1.5 ${
                balances.availableBalance < 0 ? 'text-rose-600' : 'text-orange-900'
              }`}
            >
              {formatCurrency(balances.availableBalance, currency)}
            </p>

            <div className="grid grid-cols-2 gap-3 mt-4 pt-3.5 border-t border-orange-200/60">
              <div>
                <p className="text-[11px] text-slate-500 font-medium">Total Account Balance</p>
                <p className="text-sm font-bold tabular-nums text-orange-900 mt-0.5">
                  {formatCurrency(balances.totalAccountBalance, currency)}
                </p>
              </div>
              <div>
                <p className="text-[11px] text-slate-500 font-medium">Allocated to Goals</p>
                <p className="text-sm font-bold tabular-nums text-orange-700 mt-0.5">
                  {formatCurrency(balances.totalSaved, currency)}
                </p>
              </div>
            </div>
          </div>

          {/* Back Face (3D Flip Menu) */}
          <div className="backface-hidden rotate-y-180 absolute inset-0 rounded-3xl bg-[#FFFDFB] text-orange-900 p-5 border border-orange-200/80 shadow-sm flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-orange-700">Net Worth & Quick Menu</span>
              <button
                type="button"
                onClick={() => setHeroFlipped(false)}
                className="px-2.5 py-1 rounded-full bg-orange-50 text-orange-700 text-[11px] font-semibold flex items-center gap-1"
              >
                <RotateCw className="w-3 h-3" /> Flip
              </button>
            </div>

            <div className="grid grid-cols-3 gap-2 my-1">
              <div className="p-2 rounded-2xl bg-slate-50">
                <p className="text-[10px] text-slate-500">Net Worth</p>
                <p className="text-xs font-bold tabular-nums text-orange-900 mt-0.5">
                  {formatCurrency(balances.netWorth, currency)}
                </p>
              </div>
              <div className="p-2 rounded-2xl bg-amber-50/70">
                <p className="text-[10px] text-amber-700">Income</p>
                <p className="text-xs font-bold tabular-nums text-amber-800 mt-0.5">
                  {formatCurrency(balances.totalIncome, currency)}
                </p>
              </div>
              <div className="p-2 rounded-2xl bg-rose-50/70">
                <p className="text-[10px] text-rose-600">Expenses</p>
                <p className="text-xs font-bold tabular-nums text-rose-700 mt-0.5">
                  {formatCurrency(balances.totalExpenses, currency)}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => onNavigate('budgets')}
                className="py-2 rounded-xl bg-orange-50 text-orange-800 text-xs font-semibold hover:bg-orange-100"
              >
                Edit Budgets
              </button>
              <button
                type="button"
                onClick={() => onNavigate('goals')}
                className="py-2 rounded-xl bg-orange-600 text-white text-xs font-semibold hover:bg-orange-700"
              >
                Manage Goals
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-4 gap-2">
        {[
          {
            label: 'Expense',
            icon: ArrowUpRight,
            color: 'bg-rose-50 text-rose-700 border-rose-100',
            onClick: () => onOpenAddTx('expense'),
          },
          {
            label: 'Income',
            icon: ArrowDownLeft,
            color: 'bg-amber-50 text-amber-700 border-amber-100',
            onClick: () => onOpenAddTx('income'),
          },
          {
            label: 'Save',
            icon: PiggyBank,
            color: 'bg-orange-50 text-orange-800 border-orange-100',
            onClick: () => onOpenAddTx('savings_transfer'),
          },
          {
            label: 'Reports',
            icon: BarChart3,
            color: 'bg-orange-50/80 text-orange-800 border-orange-100/70',
            onClick: () => onNavigate('analytics'),
          },
        ].map((action) => {
          const Icon = action.icon;
          return (
            <button
              key={action.label}
              type="button"
              onClick={action.onClick}
              className="flex flex-col items-center gap-1.5 py-3 px-2 rounded-2xl bg-[#FFFDFB] border border-orange-100/70 shadow-xs hover:bg-[#FFF7F2] active:scale-95 transition"
            >
              <div className={`w-9 h-9 rounded-xl border flex items-center justify-center ${action.color}`}>
                <Icon className="w-4 h-4" />
              </div>
              <span className="text-[11px] font-semibold text-slate-600">{action.label}</span>
            </button>
          );
        })}
      </div>

      {/* Daily Budget Card */}
      <div className="bg-[#FFFDFB] rounded-3xl p-4.5 border border-orange-100/70 shadow-xs">
        <div className="flex items-center justify-between mb-2">
          <div>
            <h2 className="text-sm font-bold text-orange-900">Today's Budget</h2>
            <p className="text-[11px] text-slate-500">
              {smartBudget.period.remainingDays} days left in cycle
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('budgets')}
            className="px-2.5 py-1 rounded-full bg-orange-50 text-orange-700 text-[11px] font-semibold"
          >
            Edit
          </button>
        </div>

        <div className="grid grid-cols-3 gap-2 my-3">
          <div className="p-2.5 rounded-2xl bg-[#F6F8F6]">
            <p className="text-[10px] font-medium text-slate-500">Daily Target</p>
            <p className="text-sm font-bold tabular-nums text-orange-900 mt-0.5">
              {formatCurrency(smartBudget.todayDailyBudget, currency)}
            </p>
          </div>
          <div className="p-2.5 rounded-2xl bg-[#F6F8F6]">
            <p className="text-[10px] font-medium text-slate-500">Spent Today</p>
            <p className="text-sm font-bold tabular-nums text-orange-800 mt-0.5">
              {formatCurrency(smartBudget.spentToday, currency)}
            </p>
          </div>
          <div className="p-2.5 rounded-2xl bg-[#F6F8F6]">
            <p className="text-[10px] font-medium text-slate-500">Remaining</p>
            <p
              className={`text-sm font-bold tabular-nums mt-0.5 ${
                smartBudget.todayRemaining >= 0 ? 'text-amber-700' : 'text-rose-600'
              }`}
            >
              {formatCurrency(smartBudget.todayRemaining, currency)}
            </p>
          </div>
        </div>

        <div className="h-2.5 w-full bg-orange-50/80 rounded-full overflow-hidden">
          <div
            className={`h-full rounded-full transition-all duration-500 ${
              smartBudget.todayRemaining < 0
                ? 'bg-rose-500'
                : dailyPct > 80
                  ? 'bg-amber-500'
                  : 'bg-amber-500'
            }`}
            style={{ width: `${dailyPct}%` }}
          />
        </div>
      </div>

      {/* Monthly Overview Card */}
      <div className="bg-[#FFFDFB] rounded-3xl p-4.5 border border-orange-100/70 shadow-xs">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-sm font-bold text-orange-900">Monthly Overview</h2>
          <button
            type="button"
            onClick={() => onNavigate('budgets')}
            className="text-xs font-semibold text-amber-700 flex items-center gap-0.5"
          >
            Manage <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-3 gap-2 mb-3">
          <div>
            <p className="text-[11px] text-slate-500 flex items-center gap-1">
              <TrendingUp className="w-3 h-3 text-amber-600" /> Income
            </p>
            <p className="text-sm font-bold tabular-nums text-orange-900 mt-0.5">
              {formatCurrency(smartBudget.periodIncome, currency)}
            </p>
          </div>
          <div>
            <p className="text-[11px] text-slate-500 flex items-center gap-1">
              <TrendingDown className="w-3 h-3 text-rose-500" /> Expenses
            </p>
            <p className="text-sm font-bold tabular-nums text-orange-900 mt-0.5">
              {formatCurrency(smartBudget.monthlySpent, currency)}
            </p>
          </div>
          <div>
            <p className="text-[11px] text-slate-500">Budget Left</p>
            <p
              className={`text-sm font-bold tabular-nums mt-0.5 ${
                smartBudget.monthlyRemaining >= 0 ? 'text-amber-700' : 'text-rose-600'
              }`}
            >
              {formatCurrency(smartBudget.monthlyRemaining, currency)}
            </p>
          </div>
        </div>

        <div className="flex items-center justify-between text-[11px] text-slate-500 mb-1.5">
          <span>Budget Utilization</span>
          <span className="font-semibold text-orange-800 tabular-nums">
            {Math.round(smartBudget.monthlyUtilizationPct)}% of{' '}
            {formatCurrency(smartBudget.monthlyBudget, currency)}
          </span>
        </div>
        <div className="h-2.5 w-full bg-orange-50/80 rounded-full overflow-hidden">
          <div
            className={`h-full rounded-full transition-all duration-500 ${
              smartBudget.monthlyUtilizationPct >= 100
                ? 'bg-rose-500'
                : smartBudget.monthlyUtilizationPct >= 80
                  ? 'bg-amber-500'
                  : 'bg-orange-600'
            }`}
            style={{ width: `${monthlyPct}%` }}
          />
        </div>
      </div>

      {/* Smart Insight Highlight */}
      {insights.length > 0 && (
        <div className="rounded-3xl bg-amber-50/80 border border-amber-200/70 p-4 flex items-start gap-3">
          <div className="w-8 h-8 rounded-xl bg-amber-600 text-white flex items-center justify-center shrink-0">
            <Sparkles className="w-4 h-4" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-xs font-bold text-orange-900">{insights[0].title}</p>
            <p className="text-[11px] text-amber-900/80 mt-0.5 leading-relaxed">
              {insights[0].body}
            </p>
          </div>
        </div>
      )}

      {/* Category Warnings if any */}
      {categoryBudgets.some((c) => c.status !== 'healthy') && (
        <div className="bg-amber-50/70 border border-amber-200/80 rounded-2xl p-3 flex items-center justify-between">
          <p className="text-xs font-semibold text-amber-900">
            {categoryBudgets.filter((c) => c.status !== 'healthy').length} category budget(s) need attention
          </p>
          <button
            type="button"
            onClick={() => onNavigate('budgets')}
            className="text-xs font-bold text-amber-800 underline"
          >
            View
          </button>
        </div>
      )}

      {/* Recent Transactions */}
      <div className="bg-[#FFFDFB] rounded-3xl p-4.5 border border-orange-100/70 shadow-xs">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-sm font-bold text-orange-900">Recent Transactions</h2>
          <button
            type="button"
            onClick={() => onNavigate('transactions')}
            className="text-xs font-semibold text-amber-700 flex items-center gap-0.5"
          >
            See all <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {recentTransactions.length === 0 ? (
          <p className="text-xs text-slate-400 text-center py-6">
            No transactions yet. Tap + to add your first one.
          </p>
        ) : (
          <div className="divide-y divide-orange-100/70">
            {recentTransactions.map((tx) => {
              const Icon = getCategoryIcon(tx.category);
              const isPositive = tx.type === 'income' || tx.type === 'savings_withdrawal';
              const isTransfer =
                tx.type === 'savings_transfer' || tx.type === 'savings_withdrawal';

              return (
                <div key={tx.id} className="py-2.5 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                        tx.type === 'income'
                          ? 'bg-amber-50 text-amber-700'
                          : isTransfer
                            ? 'bg-orange-50 text-orange-800'
                            : 'bg-orange-50/80 text-slate-600'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-orange-900 truncate">
                        {tx.description}
                      </p>
                      <p className="text-[11px] text-slate-400">
                        {tx.category} • {formatDateDDMMYYYY(tx.date)}
                      </p>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <p
                      className={`text-xs font-bold tabular-nums ${
                        tx.type === 'income'
                          ? 'text-amber-700'
                          : isTransfer
                            ? 'text-orange-700'
                            : 'text-orange-900'
                      }`}
                    >
                      {isPositive ? '+' : '-'}
                      {formatCurrency(tx.amount, currency)}
                    </p>
                    <p className="text-[10px] text-slate-400 capitalize">
                      {tx.type.replace('_', ' ')}
                    </p>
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
