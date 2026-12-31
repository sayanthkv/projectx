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
          <h1 className="text-xl font-bold text-[#0F1F2B]">
            {state.profile.name || 'Friend'}
          </h1>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('budgets')}
          className="text-right px-2.5 py-1.5 rounded-xl bg-white border border-slate-200/80 hover:bg-slate-50 transition"
        >
          <p className="text-[10px] text-slate-400 font-medium flex items-center justify-end gap-1">
            <Calendar className="w-3 h-3 text-[#5EA3A3]" /> Budget Cycle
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
          <div className="backface-hidden rounded-3xl bg-gradient-to-br from-[#D9F1EF] via-white to-[#F4FBFA] text-[#0F1F2B] p-5 border border-[#5EA3A3]/40/70 shadow-sm shadow-[#0F1F2B]/5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#1F4D5A]">
                Available Balance (After Goals)
              </span>
              <div className="flex items-center gap-1.5">
                <span className="px-2.5 py-0.5 rounded-full bg-[#D9F1EF] text-[11px] font-bold text-[#1F4D5A]">
                  {currency}
                </span>
                <button
                  type="button"
                  onClick={() => setHeroFlipped(true)}
                  className="p-1.5 rounded-full bg-white/90 border border-[#5EA3A3]/40/70 text-[#1F4D5A] hover:bg-[#D9F1EF]/70 transition"
                  aria-label="Flip balance card"
                >
                  <RotateCw className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
            <p
              className={`text-2xl sm:text-3xl font-extrabold tracking-tight tabular-nums mt-1.5 ${
                balances.availableBalance < 0 ? 'text-rose-600' : 'text-[#0F1F2B]'
              }`}
            >
              {formatCurrency(balances.availableBalance, currency)}
            </p>

            <div className="grid grid-cols-2 gap-3 mt-4 pt-3.5 border-t border-[#5EA3A3]/40/60">
              <div>
                <p className="text-[11px] text-slate-500 font-medium">Total Account Balance</p>
                <p className="text-sm font-bold tabular-nums text-[#0F1F2B] mt-0.5">
                  {formatCurrency(balances.totalAccountBalance, currency)}
                </p>
              </div>
              <div>
                <p className="text-[11px] text-slate-500 font-medium">Allocated to Goals</p>
                <p className="text-sm font-bold tabular-nums text-[#1F4D5A] mt-0.5">
                  {formatCurrency(balances.totalSaved, currency)}
                </p>
              </div>
            </div>
          </div>

          {/* Back Face (3D Flip Menu) */}
          <div className="backface-hidden rotate-y-180 absolute inset-0 rounded-3xl bg-white text-[#0F1F2B] p-5 border border-[#5EA3A3]/40/80 shadow-sm flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-[#1F4D5A]">Net Worth & Quick Menu</span>
              <button
                type="button"
                onClick={() => setHeroFlipped(false)}
                className="px-2.5 py-1 rounded-full bg-[#D9F1EF]/70 text-[#1F4D5A] text-[11px] font-semibold flex items-center gap-1"
              >
                <RotateCw className="w-3 h-3" /> Flip
              </button>
            </div>

            <div className="grid grid-cols-3 gap-2 my-1">
              <div className="p-2 rounded-2xl bg-slate-50">
                <p className="text-[10px] text-slate-500">Net Worth</p>
                <p className="text-xs font-bold tabular-nums text-[#0F1F2B] mt-0.5">
                  {formatCurrency(balances.netWorth, currency)}
                </p>
              </div>
              <div className="p-2 rounded-2xl bg-[#D9F1EF]/60">
                <p className="text-[10px] text-[#1F4D5A]">Income</p>
                <p className="text-xs font-bold tabular-nums text-[#1F4D5A] mt-0.5">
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
                className="py-2 rounded-xl bg-[#D9F1EF]/70 text-[#1F4D5A] text-xs font-semibold hover:bg-[#D9F1EF]"
              >
                Edit Budgets
              </button>
              <button
                type="button"
                onClick={() => onNavigate('goals')}
                className="py-2 rounded-xl bg-[#1F4D5A] text-white text-xs font-semibold hover:bg-[#0F1F2B]"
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
            color: 'bg-[#D9F1EF]/70 text-[#1F4D5A] border-[#D9F1EF]',
            onClick: () => onOpenAddTx('income'),
          },
          {
            label: 'Save',
            icon: PiggyBank,
            color: 'bg-[#D9F1EF]/70 text-[#1F4D5A] border-[#D9F1EF]',
            onClick: () => onOpenAddTx('savings_transfer'),
          },
          {
            label: 'Reports',
            icon: BarChart3,
            color: 'bg-[#D9F1EF]/70 text-[#1F4D5A] border-[#D9F1EF]/70',
            onClick: () => onNavigate('analytics'),
          },
        ].map((action) => {
          const Icon = action.icon;
          return (
            <button
              key={action.label}
              type="button"
              onClick={action.onClick}
              className="flex flex-col items-center gap-1.5 py-3 px-2 rounded-2xl bg-white border border-[#D9F1EF]/70 shadow-xs hover:bg-[#F4FBFA] active:scale-95 transition"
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
      <div className="bg-white rounded-3xl p-4.5 border border-[#D9F1EF]/70 shadow-xs">
        <div className="flex items-center justify-between mb-2">
          <div>
            <h2 className="text-sm font-bold text-[#0F1F2B]">Today's Budget</h2>
            <p className="text-[11px] text-slate-500">
              {smartBudget.period.remainingDays} days left in cycle
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('budgets')}
            className="px-2.5 py-1 rounded-full bg-[#D9F1EF]/70 text-[#1F4D5A] text-[11px] font-semibold"
          >
            Edit
          </button>
        </div>

        <div className="grid grid-cols-3 gap-2 my-3">
          <div className="p-2.5 rounded-2xl bg-[#F6F8F6]">
            <p className="text-[10px] font-medium text-slate-500">Daily Target</p>
            <p className="text-sm font-bold tabular-nums text-[#0F1F2B] mt-0.5">
              {formatCurrency(smartBudget.todayDailyBudget, currency)}
            </p>
          </div>
          <div className="p-2.5 rounded-2xl bg-[#F6F8F6]">
            <p className="text-[10px] font-medium text-slate-500">Spent Today</p>
            <p className="text-sm font-bold tabular-nums text-[#1F4D5A] mt-0.5">
              {formatCurrency(smartBudget.spentToday, currency)}
            </p>
          </div>
          <div className="p-2.5 rounded-2xl bg-[#F6F8F6]">
            <p className="text-[10px] font-medium text-slate-500">Remaining</p>
            <p
              className={`text-sm font-bold tabular-nums mt-0.5 ${
                smartBudget.todayRemaining >= 0 ? 'text-[#1F4D5A]' : 'text-rose-600'
              }`}
            >
              {formatCurrency(smartBudget.todayRemaining, currency)}
            </p>
          </div>
        </div>

        <div className="h-2.5 w-full bg-[#D9F1EF]/70 rounded-full overflow-hidden">
          <div
            className={`h-full rounded-full transition-all duration-500 ${
              smartBudget.todayRemaining < 0
                ? 'bg-rose-500'
                : dailyPct > 80
                  ? 'bg-[#5EA3A3]'
                  : 'bg-[#5EA3A3]'
            }`}
            style={{ width: `${dailyPct}%` }}
          />
        </div>
      </div>

      {/* Monthly Overview Card */}
      <div className="bg-white rounded-3xl p-4.5 border border-[#D9F1EF]/70 shadow-xs">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-sm font-bold text-[#0F1F2B]">Monthly Overview</h2>
          <button
            type="button"
            onClick={() => onNavigate('budgets')}
            className="text-xs font-semibold text-[#1F4D5A] flex items-center gap-0.5"
          >
            Manage <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-3 gap-2 mb-3">
          <div>
            <p className="text-[11px] text-slate-500 flex items-center gap-1">
              <TrendingUp className="w-3 h-3 text-[#5EA3A3]" /> Income
            </p>
            <p className="text-sm font-bold tabular-nums text-[#0F1F2B] mt-0.5">
              {formatCurrency(smartBudget.periodIncome, currency)}
            </p>
          </div>
          <div>
            <p className="text-[11px] text-slate-500 flex items-center gap-1">
              <TrendingDown className="w-3 h-3 text-rose-500" /> Expenses
            </p>
            <p className="text-sm font-bold tabular-nums text-[#0F1F2B] mt-0.5">
              {formatCurrency(smartBudget.monthlySpent, currency)}
            </p>
          </div>
          <div>
            <p className="text-[11px] text-slate-500">Budget Left</p>
            <p
              className={`text-sm font-bold tabular-nums mt-0.5 ${
                smartBudget.monthlyRemaining >= 0 ? 'text-[#1F4D5A]' : 'text-rose-600'
              }`}
            >
              {formatCurrency(smartBudget.monthlyRemaining, currency)}
            </p>
          </div>
        </div>

        <div className="flex items-center justify-between text-[11px] text-slate-500 mb-1.5">
          <span>Budget Utilization</span>
          <span className="font-semibold text-[#1F4D5A] tabular-nums">
            {Math.round(smartBudget.monthlyUtilizationPct)}% of{' '}
            {formatCurrency(smartBudget.monthlyBudget, currency)}
          </span>
        </div>
        <div className="h-2.5 w-full bg-[#D9F1EF]/70 rounded-full overflow-hidden">
          <div
            className={`h-full rounded-full transition-all duration-500 ${
              smartBudget.monthlyUtilizationPct >= 100
                ? 'bg-rose-500'
                : smartBudget.monthlyUtilizationPct >= 80
                  ? 'bg-[#5EA3A3]'
                  : 'bg-[#1F4D5A]'
            }`}
            style={{ width: `${monthlyPct}%` }}
          />
        </div>
      </div>

      {/* Smart Insight Highlight */}
      {insights.length > 0 && (
        <div className="rounded-3xl bg-[#D9F1EF]/70 border border-[#5EA3A3]/40/70 p-4 flex items-start gap-3">
          <div className="w-8 h-8 rounded-xl bg-[#5EA3A3] text-white flex items-center justify-center shrink-0">
            <Sparkles className="w-4 h-4" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-xs font-bold text-[#0F1F2B]">{insights[0].title}</p>
            <p className="text-[11px] text-[#0F1F2B]/80 mt-0.5 leading-relaxed">
              {insights[0].body}
            </p>
          </div>
        </div>
      )}

      {/* Category Warnings if any */}
      {categoryBudgets.some((c) => c.status !== 'healthy') && (
        <div className="bg-[#D9F1EF]/60 border border-[#5EA3A3]/40/80 rounded-2xl p-3 flex items-center justify-between">
          <p className="text-xs font-semibold text-[#0F1F2B]">
            {categoryBudgets.filter((c) => c.status !== 'healthy').length} category budget(s) need attention
          </p>
          <button
            type="button"
            onClick={() => onNavigate('budgets')}
            className="text-xs font-bold text-[#1F4D5A] underline"
          >
            View
          </button>
        </div>
      )}

      {/* Recent Transactions */}
      <div className="bg-white rounded-3xl p-4.5 border border-[#D9F1EF]/70 shadow-xs">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-sm font-bold text-[#0F1F2B]">Recent Transactions</h2>
          <button
            type="button"
            onClick={() => onNavigate('transactions')}
            className="text-xs font-semibold text-[#1F4D5A] flex items-center gap-0.5"
          >
            See all <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {recentTransactions.length === 0 ? (
          <p className="text-xs text-slate-400 text-center py-6">
            No transactions yet. Tap + to add your first one.
          </p>
        ) : (
          <div className="divide-y divide-[#D9F1EF]/70">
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
                          ? 'bg-[#D9F1EF]/70 text-[#1F4D5A]'
                          : isTransfer
                            ? 'bg-[#D9F1EF]/70 text-[#1F4D5A]'
                            : 'bg-[#D9F1EF]/70 text-slate-600'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-[#0F1F2B] truncate">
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
                          ? 'text-[#1F4D5A]'
                          : isTransfer
                            ? 'text-[#1F4D5A]'
                            : 'text-[#0F1F2B]'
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
