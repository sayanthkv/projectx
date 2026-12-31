import React, { useMemo, useState } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  PieChart,
  Pie,
  Cell,
  AreaChart,
  Area,
  CartesianGrid,
} from 'recharts';
import { Download, Sparkles, ArrowLeft } from 'lucide-react';
import { useFinance } from '../context/FinanceContext';
import { formatCurrency, formatMonthLabel, toISODate } from '../utils/format';
import { CATEGORY_COLORS } from '../utils/finance';
import { exportTransactionsCSV } from '../utils/csv';
import { generateSmartInsights } from '../utils/insights';

export default function AnalyticsScreen({ onBack }) {
  const { state } = useFinance();
  const currency = state.profile.currency || 'INR';

  const availableMonths = useMemo(() => {
    const set = new Set([toISODate(new Date()).slice(0, 7)]);
    for (const tx of state.transactions) {
      if (tx.date) set.add(tx.date.slice(0, 7));
    }
    return Array.from(set).sort((a, b) => b.localeCompare(a));
  }, [state.transactions]);

  const [selectedMonth, setSelectedMonth] = useState(availableMonths[0]);
  const [granularity, setGranularity] = useState('daily'); // 'daily' | 'weekly' | 'monthly'

  const monthTransactions = useMemo(
    () => state.transactions.filter((tx) => tx.date?.startsWith(selectedMonth)),
    [state.transactions, selectedMonth]
  );

  const kpis = useMemo(() => {
    let income = 0;
    let expenses = 0;
    let saved = 0;
    const catTotals = {};

    for (const tx of monthTransactions) {
      const amt = Number(tx.amount) || 0;
      if (tx.type === 'income') income += amt;
      else if (tx.type === 'expense') {
        expenses += amt;
        catTotals[tx.category] = (catTotals[tx.category] || 0) + amt;
      } else if (tx.type === 'savings_transfer') saved += amt;
      else if (tx.type === 'savings_withdrawal') saved -= amt;
    }

    const [y, m] = selectedMonth.split('-').map(Number);
    const daysInMonth = new Date(y, m, 0).getDate();
    const avgDaily = expenses / daysInMonth;

    let highestCat = '—';
    let highestAmt = 0;
    for (const [cat, amt] of Object.entries(catTotals)) {
      if (amt > highestAmt) {
        highestAmt = amt;
        highestCat = cat;
      }
    }

    // Best saving month across all transactions
    const savedByMonth = {};
    for (const tx of state.transactions) {
      const mk = tx.date?.slice(0, 7);
      if (!mk) continue;
      if (tx.type === 'savings_transfer') {
        savedByMonth[mk] = (savedByMonth[mk] || 0) + (Number(tx.amount) || 0);
      }
    }
    let bestMonth = '—';
    let bestAmt = 0;
    for (const [mk, amt] of Object.entries(savedByMonth)) {
      if (amt > bestAmt) {
        bestAmt = amt;
        bestMonth = formatMonthLabel(mk);
      }
    }

    return {
      income,
      expenses,
      saved: Math.max(0, saved),
      avgDaily,
      highestCat,
      bestMonth,
      catTotals,
    };
  }, [monthTransactions, selectedMonth, state.transactions]);

  // Spending Chart Data (Daily / Weekly / Monthly)
  const spendingSeries = useMemo(() => {
    if (granularity === 'daily') {
      const byDay = {};
      for (const tx of monthTransactions) {
        if (tx.type !== 'expense') continue;
        const day = tx.date.slice(8, 10);
        byDay[day] = (byDay[day] || 0) + Number(tx.amount);
      }
      return Object.entries(byDay)
        .sort((a, b) => a[0].localeCompare(b[0]))
        .map(([day, amount]) => ({ label: day, amount }));
    }

    if (granularity === 'weekly') {
      const weeks = { W1: 0, W2: 0, W3: 0, W4: 0, W5: 0 };
      for (const tx of monthTransactions) {
        if (tx.type !== 'expense') continue;
        const d = Number(tx.date.slice(8, 10));
        const w = `W${Math.min(5, Math.ceil(d / 7))}`;
        weeks[w] += Number(tx.amount);
      }
      return Object.entries(weeks).map(([label, amount]) => ({ label, amount }));
    }

    // Monthly across all data
    const byMonth = {};
    for (const tx of state.transactions) {
      if (tx.type !== 'expense') continue;
      const mk = tx.date.slice(0, 7);
      byMonth[mk] = (byMonth[mk] || 0) + Number(tx.amount);
    }
    return Object.entries(byMonth)
      .sort((a, b) => a[0].localeCompare(b[0]))
      .map(([mk, amount]) => ({ label: mk.slice(5), amount }));
  }, [granularity, monthTransactions, state.transactions]);

  const categoryPieData = useMemo(
    () =>
      Object.entries(kpis.catTotals).map(([name, value]) => ({
        name,
        value,
        color: CATEGORY_COLORS[name] || '#64748B',
      })),
    [kpis.catTotals]
  );

  const incomeVsExpenseData = useMemo(
    () => [
      { name: 'Income', amount: kpis.income, fill: '#F97316' },
      { name: 'Expenses', amount: kpis.expenses, fill: '#F43F5E' },
      { name: 'Saved', amount: kpis.saved, fill: '#FB923C' },
    ],
    [kpis]
  );

  const savingsGrowthData = useMemo(() => {
    const sorted = [...state.savings_contributions].sort((a, b) =>
      a.date.localeCompare(b.date)
    );
    let running = 0;
    return sorted.map((c) => {
      running += c.type === 'deposit' ? Number(c.amount) : -Number(c.amount);
      return {
        date: c.date.slice(5),
        total: Math.max(0, running),
      };
    });
  }, [state.savings_contributions]);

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

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          {onBack && (
            <button
              type="button"
              onClick={onBack}
              className="w-8 h-8 rounded-full bg-[#FFFDFB] border border-orange-100 flex items-center justify-center text-slate-600"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
          )}
          <div>
            <h1 className="text-xl font-bold text-orange-900">Analytics & Reports</h1>
            <p className="text-xs text-slate-500">Spending trends, savings & CSV export.</p>
          </div>
        </div>

        <button
          type="button"
          onClick={() =>
            exportTransactionsCSV(
              monthTransactions,
              `project-x-${selectedMonth}.csv`
            )
          }
          className="px-3 py-1.5 rounded-xl bg-orange-600 text-white text-xs font-semibold flex items-center gap-1.5"
        >
          <Download className="w-3.5 h-3.5" /> CSV
        </button>
      </div>

      {/* Month Selector */}
      <select
        value={selectedMonth}
        onChange={(e) => setSelectedMonth(e.target.value)}
        className="w-full px-3.5 py-2.5 rounded-2xl bg-[#FFFDFB] border border-orange-100 text-xs font-bold text-orange-900"
      >
        {availableMonths.map((mk) => (
          <option key={mk} value={mk}>
            {formatMonthLabel(mk)}
          </option>
        ))}
      </select>

      {/* KPI Grid */}
      <div className="grid grid-cols-2 gap-2.5">
        <div className="bg-[#FFFDFB] rounded-2xl p-3.5 border border-orange-100/70">
          <p className="text-[11px] text-slate-500">Total Income</p>
          <p className="text-base font-bold tabular-nums text-orange-700 mt-0.5">
            {formatCurrency(kpis.income, currency)}
          </p>
        </div>
        <div className="bg-[#FFFDFB] rounded-2xl p-3.5 border border-orange-100/70">
          <p className="text-[11px] text-slate-500">Total Expenses</p>
          <p className="text-base font-bold tabular-nums text-orange-900 mt-0.5">
            {formatCurrency(kpis.expenses, currency)}
          </p>
        </div>
        <div className="bg-[#FFFDFB] rounded-2xl p-3.5 border border-orange-100/70">
          <p className="text-[11px] text-slate-500">Total Saved</p>
          <p className="text-base font-bold tabular-nums text-orange-700 mt-0.5">
            {formatCurrency(kpis.saved, currency)}
          </p>
        </div>
        <div className="bg-[#FFFDFB] rounded-2xl p-3.5 border border-orange-100/70">
          <p className="text-[11px] text-slate-500">Avg Daily Spend</p>
          <p className="text-base font-bold tabular-nums text-orange-900 mt-0.5">
            {formatCurrency(kpis.avgDaily, currency)}
          </p>
        </div>
        <div className="bg-[#FFFDFB] rounded-2xl p-3.5 border border-orange-100/70">
          <p className="text-[11px] text-slate-500">Top Category</p>
          <p className="text-sm font-bold text-orange-900 mt-0.5 truncate">{kpis.highestCat}</p>
        </div>
        <div className="bg-[#FFFDFB] rounded-2xl p-3.5 border border-orange-100/70">
          <p className="text-[11px] text-slate-500">Best Saving Month</p>
          <p className="text-sm font-bold text-orange-900 mt-0.5 truncate">{kpis.bestMonth}</p>
        </div>
      </div>

      {/* Spending Chart (Daily / Weekly / Monthly) */}
      <div className="bg-[#FFFDFB] rounded-3xl p-4 border border-orange-100/70 shadow-xs">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-sm font-bold text-orange-900">Spending Trend</h2>
          <div className="flex gap-1 bg-orange-50/80 p-0.5 rounded-xl">
            {['daily', 'weekly', 'monthly'].map((g) => (
              <button
                key={g}
                type="button"
                onClick={() => setGranularity(g)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold capitalize ${
                  granularity === g ? 'bg-[#FFFDFB] text-orange-900 shadow-2xs' : 'text-slate-500'
                }`}
              >
                {g}
              </button>
            ))}
          </div>
        </div>
        <div className="h-48 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={spendingSeries}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
              <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#71717a' }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 10, fill: '#71717a' }} axisLine={false} tickLine={false} width={42} />
              <Tooltip formatter={(val) => formatCurrency(val, currency)} />
              <Bar dataKey="amount" fill="#FB923C" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Category Pie Chart */}
      <div className="bg-[#FFFDFB] rounded-3xl p-4 border border-orange-100/70 shadow-xs">
        <h2 className="text-sm font-bold text-orange-900 mb-2">Category Breakdown</h2>
        {categoryPieData.length === 0 ? (
          <p className="text-xs text-slate-400 text-center py-8">No expenses for this month.</p>
        ) : (
          <>
            <div className="h-48 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={categoryPieData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={45}
                    outerRadius={72}
                    paddingAngle={2}
                  >
                    {categoryPieData.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(val) => formatCurrency(val, currency)} />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="flex flex-wrap gap-2 mt-2">
              {categoryPieData.map((c) => (
                <span
                  key={c.name}
                  className="inline-flex items-center gap-1.5 text-[11px] text-slate-600 bg-[#FFF7F2] px-2.5 py-1 rounded-full"
                >
                  <span className="w-2 h-2 rounded-full" style={{ backgroundColor: c.color }} />
                  {c.name}
                </span>
              ))}
            </div>
          </>
        )}
      </div>

      {/* Income vs Expense */}
      <div className="bg-[#FFFDFB] rounded-3xl p-4 border border-orange-100/70 shadow-xs">
        <h2 className="text-sm font-bold text-orange-900 mb-3">Income vs Expense vs Saved</h2>
        <div className="h-44 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={incomeVsExpenseData}>
              <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#71717a' }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 10, fill: '#71717a' }} axisLine={false} tickLine={false} width={45} />
              <Tooltip formatter={(val) => formatCurrency(val, currency)} />
              <Bar dataKey="amount" radius={[8, 8, 0, 0]}>
                {incomeVsExpenseData.map((entry) => (
                  <Cell key={entry.name} fill={entry.fill} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Savings Growth */}
      {savingsGrowthData.length > 0 && (
        <div className="bg-[#FFFDFB] rounded-3xl p-4 border border-orange-100/70 shadow-xs">
          <h2 className="text-sm font-bold text-orange-900 mb-3">Savings Growth</h2>
          <div className="h-44 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={savingsGrowthData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                <XAxis dataKey="date" tick={{ fontSize: 10, fill: '#71717a' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 10, fill: '#71717a' }} axisLine={false} tickLine={false} width={45} />
                <Tooltip formatter={(val) => formatCurrency(val, currency)} />
                <Area
                  type="monotone"
                  dataKey="total"
                  stroke="#F59E0B"
                  fill="#F97316"
                  fillOpacity={0.2}
                  strokeWidth={2}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* Smart Insights */}
      <div className="bg-[#FFFDFB] rounded-3xl p-4 border border-orange-100/70 shadow-xs space-y-2.5">
        <h2 className="text-sm font-bold text-orange-900 flex items-center gap-1.5">
          <Sparkles className="w-4 h-4 text-amber-600" /> Smart Financial Insights
        </h2>
        {insights.map((ins) => (
          <div key={ins.id} className="p-3 rounded-2xl bg-[#FFF8F5] border border-orange-100/70">
            <p className="text-xs font-bold text-orange-900">{ins.title}</p>
            <p className="text-[11px] text-slate-500 mt-0.5">{ins.body}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
