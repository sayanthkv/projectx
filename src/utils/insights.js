import { formatCurrency, addDaysISO, toISODate } from './format.js';
import { calculateSmartBudget, calculateCategoryBudgets } from './finance.js';

/**
 * Rule-based Smart Financial Insights Engine.
 * Strictly derived from actual stored records — never fabricates data.
 */
export function generateSmartInsights({
  profile,
  transactions = [],
  budgetCategories = [],
  savingsGoals = [],
  noSpendDays = [],
}) {
  const insights = [];
  const currency = profile?.currency || 'INR';
  const todayISO = toISODate(new Date());
  const smart = calculateSmartBudget(profile, transactions, new Date());

  // 1. Today's remaining budget insight
  if (smart.monthlyBudget > 0) {
    if (smart.todayRemaining >= 0) {
      insights.push({
        id: 'daily-remaining',
        tone: smart.carryForwardDelta >= 0 ? 'positive' : 'neutral',
        title: `You have ${formatCurrency(smart.todayRemaining, currency)} left for today`,
        body:
          smart.carryForwardDelta > 1
            ? `Smart carry-forward added ${formatCurrency(smart.carryForwardDelta, currency)}/day from your earlier savings.`
            : smart.carryForwardDelta < -1
              ? `Adjusted by ${formatCurrency(Math.abs(smart.carryForwardDelta), currency)}/day to keep your monthly budget on track.`
              : `Your daily allocation is steady at ${formatCurrency(smart.todayDailyBudget, currency)}.`,
      });
    } else {
      insights.push({
        id: 'daily-overspent',
        tone: 'warning',
        title: `Today's spending exceeded by ${formatCurrency(Math.abs(smart.todayRemaining), currency)}`,
        body: `Future daily budgets will automatically rebalance to protect your ${formatCurrency(smart.monthlyBudget, currency)} monthly limit.`,
      });
    }
  }

  // 2. Week-over-week category comparison
  const thisWeekStart = addDaysISO(todayISO, -6);
  const lastWeekStart = addDaysISO(todayISO, -13);
  const lastWeekEnd = addDaysISO(todayISO, -7);

  const thisWeekByCat = {};
  const lastWeekByCat = {};

  for (const tx of transactions) {
    if (tx.type !== 'expense') continue;
    const d = tx.date?.slice(0, 10);
    const amt = Number(tx.amount) || 0;
    if (d >= thisWeekStart && d <= todayISO) {
      thisWeekByCat[tx.category] = (thisWeekByCat[tx.category] || 0) + amt;
    } else if (d >= lastWeekStart && d <= lastWeekEnd) {
      lastWeekByCat[tx.category] = (lastWeekByCat[tx.category] || 0) + amt;
    }
  }

  let topSpike = null;
  for (const [cat, thisAmt] of Object.entries(thisWeekByCat)) {
    const prevAmt = lastWeekByCat[cat] || 0;
    if (prevAmt > 100 && thisAmt > prevAmt) {
      const pctIncrease = Math.round(((thisAmt - prevAmt) / prevAmt) * 100);
      if (pctIncrease >= 15 && (!topSpike || pctIncrease > topSpike.pctIncrease)) {
        topSpike = { cat, pctIncrease, diff: thisAmt - prevAmt };
      }
    }
  }

  if (topSpike) {
    insights.push({
      id: 'weekly-spike',
      tone: 'warning',
      title: `You spent ${topSpike.pctIncrease}% more on ${topSpike.cat} this week`,
      body: `That's ${formatCurrency(topSpike.diff, currency)} higher than last week. Consider setting a tighter cap or cooking/commuting alternatives.`,
    });
  }

  // 3. Monthly savings progress
  if (smart.periodSaved > 0) {
    insights.push({
      id: 'monthly-saved',
      tone: 'positive',
      title: `You saved ${formatCurrency(smart.periodSaved, currency)} this budget cycle`,
      body: `Great discipline! Savings transfers are kept separate from your daily spending budget.`,
    });
  }

  // 4. Category budget warnings
  const catStatuses = calculateCategoryBudgets(
    budgetCategories,
    transactions,
    smart.period.startISO,
    smart.period.endISO
  );
  const criticalCat = catStatuses.find((c) => c.status === 'exceeded' || c.status === 'warning_90');
  if (criticalCat) {
    insights.push({
      id: `cat-warn-${criticalCat.category}`,
      tone: 'warning',
      title:
        criticalCat.status === 'exceeded'
          ? `${criticalCat.category} budget exceeded (${Math.round(criticalCat.pct)}%)`
          : `${criticalCat.category} is at ${Math.round(criticalCat.pct)}% of its limit`,
      body:
        criticalCat.remaining >= 0
          ? `Only ${formatCurrency(criticalCat.remaining, currency)} remaining for ${criticalCat.category} this period.`
          : `You are ${formatCurrency(Math.abs(criticalCat.remaining), currency)} over your ${criticalCat.category} budget.`,
    });
  }

  // 5. Closest savings goal milestone
  const activeGoals = savingsGoals
    .filter((g) => Number(g.target_amount) > 0 && Number(g.current_amount) < Number(g.target_amount))
    .map((g) => ({
      ...g,
      pct: (Number(g.current_amount) / Number(g.target_amount)) * 100,
      rem: Number(g.target_amount) - Number(g.current_amount),
    }))
    .sort((a, b) => b.pct - a.pct);

  if (activeGoals.length > 0 && activeGoals[0].pct >= 60) {
    const g = activeGoals[0];
    insights.push({
      id: `goal-close-${g.id}`,
      tone: 'positive',
      title: `You are ${Math.round(g.pct)}% toward your ${g.name} goal`,
      body: `Just ${formatCurrency(g.rem, currency)} more to reach your target!`,
    });
  }

  // 6. No-spend streak encouragement
  if (noSpendDays.length > 0) {
    insights.push({
      id: 'no-spend-count',
      tone: 'neutral',
      title: `${noSpendDays.length} no-spend day${noSpendDays.length === 1 ? '' : 's'} logged`,
      body: `Every no-spend day boosts your carry-forward daily budget for the rest of the month.`,
    });
  }

  if (insights.length === 0) {
    insights.push({
      id: 'getting-started',
      tone: 'neutral',
      title: 'Start logging transactions for smart insights',
      body: 'As you record expenses, income, and savings goals, Project X will surface personalized spending trends here.',
    });
  }

  return insights.slice(0, 5);
}
