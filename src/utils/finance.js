import { addDaysISO, getBudgetPeriod, parseLocalDate, toISODate } from './format.js';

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
  Food: '#1F4D5A',
  Transportation: '#5EA3A3',
  Shopping: '#8B5CF6',
  Entertainment: '#5EA3A3',
  Bills: '#EF4444',
  Education: '#3B82F6',
  Health: '#EC4899',
  'Personal Care': '#14B8A6',
  Travel: '#1F4D5A',
  Other: '#64748B',
  Savings: '#5EA3A3',
};

export const GOAL_PRIORITY_ORDER = {
  top: 0,
  high: 1,
  medium: 2,
  low: 3,
};

export function sortGoalsByPriority(goals = []) {
  return [...goals].sort((a, b) => {
    const pa = GOAL_PRIORITY_ORDER[a.priority || 'medium'] ?? 2;
    const pb = GOAL_PRIORITY_ORDER[b.priority || 'medium'] ?? 2;
    if (pa !== pb) return pa - pb;
    return String(a.name || '').localeCompare(String(b.name || ''));
  });
}

/**
 * Compute core financial balances strictly from stored transaction records, goals, and unsettled lent records.
 * - Income increases Available Balance.
 * - Expense decreases Available Balance.
 * - Unsettled lent amounts decrease Available Balance without counting as monthly expenses.
 * - Savings Transfer (deposit to goal) decreases Available Balance (NOT counted as an expense).
 * - Savings Withdrawal (from goal) increases Available Balance (NOT counted as income).
 */
export function calculateBalances(profile, transactions = [], savingsGoals = [], lentRecords = []) {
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

  const totalLentOwed = lentRecords
    .filter((r) => !r.is_settled)
    .reduce((sum, r) => sum + (Number(r.amount) || 0), 0);

  const netSavingsTransferred = totalGoalDeposits - totalGoalWithdrawals;
  const totalAccountBalance = openingBalance + totalIncome - totalExpenses - totalLentOwed;
  const availableBalance = totalAccountBalance - netSavingsTransferred;
  const totalSaved = savingsGoals.reduce((sum, g) => sum + (Number(g.current_amount) || 0), 0);
  const netWorth = availableBalance + totalSaved + totalLentOwed;

  return {
    openingBalance,
    totalIncome,
    totalExpenses,
    totalLentOwed,
    totalGoalDeposits,
    totalGoalWithdrawals,
    netSavingsTransferred,
    totalAccountBalance,
    availableBalance,
    totalSaved,
    netWorth,
  };
}

/**
 * Daily & Monthly Budget Calculator.
 * - Does NOT divide monthlyBudget across days; uses the user's explicit daily_budget.
 * - Supports negative remaining balances and negative budget/balance values.
 * - Supports custom monthly cycle dates (e.g., 14th to 13th or explicit start/end dates).
 */
export function calculateSmartBudget(profile, transactions = [], refDate = new Date()) {
  const monthlyBudget = Number(profile?.monthly_budget) || 0;
  const dailyBudget = Number(profile?.daily_budget) || 0;
  const startDay = Number(profile?.budget_start_day) || 1;
  const period = getBudgetPeriod(
    refDate,
    startDay,
    profile?.cycle_start_date || null,
    profile?.cycle_end_date || null
  );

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

  const todayDailyBudget = dailyBudget;
  const todayRemaining = todayDailyBudget - spentToday;

  const monthlyUtilizationPct = monthlyBudget > 0
    ? (monthlySpent / monthlyBudget) * 100
    : monthlySpent > 0 ? 100 : 0;

  const dailyUtilizationPct = todayDailyBudget > 0
    ? (spentToday / todayDailyBudget) * 100
    : spentToday > 0 ? 100 : 0;

  return {
    period,
    monthlyBudget,
    monthlySpent,
    monthlyRemaining,
    monthlyUtilizationPct,
    todayDailyBudget,
    spentBeforeToday,
    spentToday,
    todayRemaining,
    dailyUtilizationPct,
    periodIncome,
    periodSaved,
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

/**
 * Calculate money saved from staying under the daily spending limit
 * across the current monthly cycle (from cycle start up to today).
 */
export function calculateDailySavings(profile, transactions = [], refDate = new Date()) {
  const dailyBudget = Number(profile?.daily_budget) || 0;
  const startDay = Number(profile?.budget_start_day) || 14;
  const period = getBudgetPeriod(
    refDate,
    startDay,
    profile?.cycle_start_date || null,
    profile?.cycle_end_date || null
  );

  const spentByDate = {};
  for (const tx of transactions) {
    if (tx.type !== 'expense') continue;
    const d = tx.date?.slice(0, 10);
    if (!d || d < period.startISO || d > period.endISO) continue;
    spentByDate[d] = (spentByDate[d] || 0) + (Number(tx.amount) || 0);
  }

  const lastDate = period.todayISO <= period.endISO ? period.todayISO : period.endISO;
  const days = [];
  let cursor = period.startISO;
  let safety = 0;

  while (cursor <= lastDate && safety < 62) {
    const spent = spentByDate[cursor] || 0;
    const diff = dailyBudget - spent;
    const saved = dailyBudget > 0 ? Math.max(0, diff) : 0;
    const overspent = dailyBudget > 0 ? Math.max(0, -diff) : 0;
    const isToday = cursor === period.todayISO;

    days.push({
      date: cursor,
      dailyBudget,
      spent,
      saved,
      overspent,
      isToday,
      underLimit: dailyBudget > 0 && spent < dailyBudget,
    });

    cursor = addDaysISO(cursor, 1);
    safety += 1;
  }

  const completedDays = days.filter((d) => !d.isToday);
  const completedDaysSaved = completedDays.reduce((sum, d) => sum + d.saved, 0);

  const todayEntry = days.find((d) => d.isToday);
  const todayPendingReserve = todayEntry ? todayEntry.saved : 0;
  // Today's unspent limit only moves into Reserve tomorrow (after 11:59 PM local time)
  const totalSaved = completedDaysSaved;
  const totalExtraUsed = days.reduce((sum, d) => sum + d.overspent, 0);
  const daysUnderLimit = completedDays.filter((d) => d.underLimit).length;
  const daysOverLimit = days.filter((d) => d.overspent > 0).length;

  let sweptReserve = 0;
  for (const tx of transactions) {
    if (tx.type !== 'savings_transfer') continue;
    const d = tx.date?.slice(0, 10);
    if (!d || d < period.startISO || d > period.endISO) continue;
    if (String(tx.notes || '').toLowerCase().includes('reserve sweep')) {
      sweptReserve += Math.max(0, Number(tx.amount) || 0);
    }
  }
  sweptReserve = Math.round((sweptReserve + Number.EPSILON) * 100) / 100;

  const grossReserve = totalSaved - totalExtraUsed;
  const netReserve = Math.round((grossReserve - sweptReserve + Number.EPSILON) * 100) / 100;

  return {
    period,
    dailyBudget,
    completedDaysSaved,
    todayPendingReserve,
    totalSaved,
    totalExtraUsed,
    sweptReserve,
    grossReserve,
    netReserve,
    daysUnderLimit,
    daysOverLimit,
    completedDaysCount: completedDays.length,
    totalElapsedDays: days.length,
    days: [...days].reverse(), // newest first
  };
}

/**
 * Compare current cycle spending (and daily average) against the previous cycle.
 */
export function calculateCycleComparison(
  profile,
  transactions = [],
  targetType = 'expense',
  refDate = new Date()
) {
  const startDay = Number(profile?.budget_start_day) || 14;
  const current = getBudgetPeriod(
    refDate,
    startDay,
    profile?.cycle_start_date || null,
    profile?.cycle_end_date || null
  );

  const prevEndISO = addDaysISO(current.startISO, -1);
  const prevPeriod = current.isCustomRange
    ? {
        startISO: addDaysISO(prevEndISO, -(current.totalDays - 1)),
        endISO: prevEndISO,
      }
    : getBudgetPeriod(parseLocalDate(prevEndISO), startDay);

  let currentTotal = 0;
  let prevTotal = 0;

  for (const tx of transactions) {
    if (tx.type !== targetType) continue;
    const d = tx.date?.slice(0, 10);
    if (!d) continue;
    const amt = Number(tx.amount) || 0;
    if (d >= current.startISO && d <= current.endISO) {
      currentTotal += amt;
    } else if (d >= prevPeriod.startISO && d <= prevPeriod.endISO) {
      prevTotal += amt;
    }
  }

  const diff = currentTotal - prevTotal;
  const pctChange = prevTotal > 0 ? Math.round((diff / prevTotal) * 100) : null;
  const dailyAvg = current.elapsedDays > 0 ? currentTotal / current.elapsedDays : 0;

  return {
    current,
    prevPeriod,
    currentTotal,
    prevTotal,
    diff,
    pctChange,
    dailyAvg,
  };
}
