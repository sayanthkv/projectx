import { getBudgetPeriod, toISODate } from './format.js';

export const DEFAULT_EXPENSE_CATEGORIES = [
  'Food',
  'Transportation',
  'Shopping',
  'Entertainment',
  'Bills',
  'Education',
  'Health',
  'Personal Care',
  'Travel',
  'Other',
];

export const DEFAULT_INCOME_CATEGORIES = [
  'Salary',
  'Freelance',
  'Business',
  'Investments',
  'Gift',
  'Refund',
  'Other Income',
];

export const CATEGORY_COLORS = {
  Food: '#10B981',
  Transportation: '#0EA5E9',
  Shopping: '#8B5CF6',
  Entertainment: '#F59E0B',
  Bills: '#EF4444',
  Education: '#3B82F6',
  Health: '#EC4899',
  'Personal Care': '#14B8A6',
  Travel: '#6366F1',
  Other: '#64748B',
  Savings: '#059669',
};

/**
 * Compute core financial balances strictly from stored transaction records and profile opening balance.
 * - Income increases Available Balance.
 * - Expense decreases Available Balance.
 * - Savings Transfer (deposit to goal) decreases Available Balance (NOT counted as an expense).
 * - Savings Withdrawal (from goal) increases Available Balance (NOT counted as income).
 */
export function calculateBalances(profile, transactions = [], savingsGoals = []) {
  const openingBalance = Number(profile?.opening_balance) || 0;

  let totalIncome = 0;
  let totalExpenses = 0;
  let totalGoalDeposits = 0;
  let totalGoalWithdrawals = 0;

  for (const tx of transactions) {
    const amt = Number(tx.amount) || 0;
    if (tx.type === 'income') {
      totalIncome += amt;
    } else if (tx.type === 'expense') {
      totalExpenses += amt;
    } else if (tx.type === 'savings_transfer') {
      totalGoalDeposits += amt;
    } else if (tx.type === 'savings_withdrawal') {
      totalGoalWithdrawals += amt;
    }
  }

  const netSavingsTransferred = totalGoalDeposits - totalGoalWithdrawals;
  const availableBalance = openingBalance + totalIncome - totalExpenses - netSavingsTransferred;
  const totalSaved = savingsGoals.reduce((sum, g) => sum + (Number(g.current_amount) || 0), 0);
  const netWorth = availableBalance + totalSaved;

  return {
    openingBalance,
    totalIncome,
    totalExpenses,
    totalGoalDeposits,
    totalGoalWithdrawals,
    netSavingsTransferred,
    availableBalance,
    totalSaved,
    netWorth,
  };
}

/**
 * Smart Daily & Monthly Budget Engine with exact carry-forward reconciliation.
 * Avoids double-counting:
 *   Today's Daily Budget = Remaining Monthly Budget at start of today / Remaining Days (including today).
 *   Unused daily budget or overspending automatically adjusts future daily allocations while
 *   guaranteeing: spentBeforeToday + todayDailyBudget * remainingDays === monthlyBudget.
 */
export function calculateSmartBudget(profile, transactions = [], refDate = new Date()) {
  const monthlyBudget = Math.max(0, Number(profile?.monthly_budget) || 0);
  const startDay = Number(profile?.budget_start_day) || 1;
  const period = getBudgetPeriod(refDate, startDay);

  let spentBeforeToday = 0;
  let spentToday = 0;
  let periodIncome = 0;
  let periodSaved = 0;

  for (const tx of transactions) {
    const d = tx.date?.slice(0, 10);
    if (!d || d < period.startISO || d > period.endISO) continue;
    const amt = Number(tx.amount) || 0;

    if (tx.type === 'expense') {
      if (d < period.todayISO) {
        spentBeforeToday += amt;
      } else if (d === period.todayISO) {
        spentToday += amt;
      }
    } else if (tx.type === 'income') {
      periodIncome += amt;
    } else if (tx.type === 'savings_transfer') {
      periodSaved += amt;
    } else if (tx.type === 'savings_withdrawal') {
      periodSaved -= amt;
    }
  }

  const monthlySpent = spentBeforeToday + spentToday;
  const monthlyRemaining = monthlyBudget - monthlySpent;
  const remainingAtStartOfToday = monthlyBudget - spentBeforeToday;

  const initialDailyAllocation = period.totalDays > 0 ? monthlyBudget / period.totalDays : 0;
  const todayDailyBudget = remainingAtStartOfToday > 0
    ? remainingAtStartOfToday / period.remainingDays
    : 0;

  const todayRemaining = todayDailyBudget - spentToday;
  const carryForwardDelta = todayDailyBudget - initialDailyAllocation;

  const monthlyUtilizationPct = monthlyBudget > 0
    ? Math.min(999, (monthlySpent / monthlyBudget) * 100)
    : 0;

  const dailyUtilizationPct = todayDailyBudget > 0
    ? Math.min(999, (spentToday / todayDailyBudget) * 100)
    : spentToday > 0 ? 100 : 0;

  return {
    period,
    monthlyBudget,
    monthlySpent,
    monthlyRemaining,
    monthlyUtilizationPct,
    initialDailyAllocation,
    todayDailyBudget,
    spentBeforeToday,
    spentToday,
    todayRemaining,
    dailyUtilizationPct,
    carryForwardDelta,
    periodIncome,
    periodSaved: Math.max(0, periodSaved),
  };
}

/**
 * Compute spending progress per category budget for the current budget period.
 */
export function calculateCategoryBudgets(budgetCategories = [], transactions = [], periodStartISO, periodEndISO) {
  const spentByCategory = {};
  for (const tx of transactions) {
    if (tx.type !== 'expense') continue;
    const d = tx.date?.slice(0, 10);
    if (!d || d < periodStartISO || d > periodEndISO) continue;
    spentByCategory[tx.category] = (spentByCategory[tx.category] || 0) + (Number(tx.amount) || 0);
  }

  return budgetCategories.map((bc) => {
    const limit = Number(bc.monthly_limit) || 0;
    const spent = spentByCategory[bc.category] || 0;
    const pct = limit > 0 ? (spent / limit) * 100 : 0;
    let status = 'healthy';
    if (pct >= 100) status = 'exceeded';
    else if (pct >= 90) status = 'warning_90';
    else if (pct >= 75) status = 'warning_75';

    return {
      ...bc,
      spent,
      remaining: limit - spent,
      pct,
      status,
    };
  });
}

/**
 * Estimate completion date for a savings goal based on contribution pace or target date.
 */
export function getGoalMetrics(goal, contributions = []) {
  const target = Number(goal.target_amount) || 0;
  const current = Number(goal.current_amount) || 0;
  const remaining = Math.max(0, target - current);
  const pct = target > 0 ? Math.min(100, (current / target) * 100) : 0;

  if (remaining <= 0) {
    return {
      pct: 100,
      remaining: 0,
      estimatedDateISO: null,
      statusLabel: 'Goal reached!',
    };
  }

  const goalContribs = contributions.filter((c) => c.goal_id === goal.id && c.type === 'deposit');
  if (goalContribs.length >= 2) {
    const sorted = [...goalContribs].sort((a, b) => a.date.localeCompare(b.date));
    const firstDate = new Date(sorted[0].date);
    const lastDate = new Date();
    const daysElapsed = Math.max(7, Math.round((lastDate - firstDate) / (1000 * 60 * 60 * 24)));
    const totalContributed = sorted.reduce((s, c) => s + (Number(c.amount) || 0), 0);
    const dailyRate = totalContributed / daysElapsed;
    if (dailyRate > 0) {
      const daysNeeded = Math.ceil(remaining / dailyRate);
      const est = new Date();
      est.setDate(est.getDate() + daysNeeded);
      return {
        pct,
        remaining,
        estimatedDateISO: toISODate(est),
        statusLabel: `${daysNeeded} days at current pace`,
      };
    }
  }

  return {
    pct,
    remaining,
    estimatedDateISO: goal.target_date || null,
    statusLabel: goal.target_date ? 'On track to target date' : 'Add contributions to estimate',
  };
}
