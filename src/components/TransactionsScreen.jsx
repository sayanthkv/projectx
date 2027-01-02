import React, { useMemo, useState } from 'react';
import { Search, Pencil, Trash2 } from 'lucide-react';
import { ResponsiveContainer, PieChart, Pie, Cell, Tooltip } from 'recharts';
import { useFinance } from '../context/FinanceContext';
import { formatCurrency, formatDateDDMMYYYY } from '../utils/format';
import { calculateCycleComparison } from '../utils/finance';
import { getCategoryIcon } from '../utils/icons';

const CHART_COLORS = [
  '#3B82F6', // blue
  '#10B981', // emerald
  '#F59E0B', // amber
  '#8B5CF6', // violet
  '#F43F5E', // rose
  '#06B6D4', // cyan
  '#EC4899', // pink
  '#6366F1', // indigo
  '#84CC16', // lime
  '#64748B', // slate
];

export default function TransactionsScreen({ onEditTx }) {
  const { state, deleteTransaction } = useFinance();
  const currency = state.profile.currency || 'INR';

  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('all'); // 'all' | 'expense' | 'income'

  const filtered = useMemo(() => {
    return state.transactions.filter((tx) => {
      if (typeFilter === 'expense' && tx.type !== 'expense') return false;
      if (typeFilter === 'income' && tx.type !== 'income') return false;

      if (search.trim()) {
        const q = search.toLowerCase();
        const match =
          tx.description?.toLowerCase().includes(q) ||
          tx.category?.toLowerCase().includes(q) ||
          tx.notes?.toLowerCase().includes(q);
        if (!match) return false;
      }
      return true;
    });
  }, [state.transactions, typeFilter, search]);

  const categoryData = useMemo(() => {
    const targetType = typeFilter === 'income' ? 'income' : 'expense';
    const totals = {};
    let grandTotal = 0;

    for (const tx of filtered) {
      if (tx.type !== targetType) continue;
      const amt = Math.abs(Number(tx.amount) || 0);
      if (amt === 0) continue;
      totals[tx.category] = (totals[tx.category] || 0) + amt;
      grandTotal += amt;
    }

    return {
      targetType,
      grandTotal,
      items: Object.entries(totals)
        .sort((a, b) => b[1] - a[1])
        .map(([name, value], idx) => ({
          name,
          value,
          pct: grandTotal > 0 ? Math.round((value / grandTotal) * 100) : 0,
          color: CHART_COLORS[idx % CHART_COLORS.length],
        })),
    };
  }, [filtered, typeFilter]);

  const cycleCompare = useMemo(
    () =>
      calculateCycleComparison(
        state.profile,
        state.transactions,
        typeFilter === 'income' ? 'income' : 'expense',
        new Date()
      ),
    [state.profile, state.transactions, typeFilter]
  );

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-bold text-slate-800">Activity</h1>

      <div className="relative">
        <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search transactions..."
          className="w-full pl-10 pr-4 py-2.5 rounded-2xl bg-white border border-slate-200/80 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
        />
      </div>

      <div className="grid grid-cols-3 gap-1.5 p-1 bg-slate-200/60 rounded-2xl">
        {[
          { id: 'all', label: 'All' },
          { id: 'expense', label: 'Expenses' },
          { id: 'income', label: 'Income' },
        ].map((pill) => (
          <button
            key={pill.id}
            type="button"
            onClick={() => setTypeFilter(pill.id)}
            className={`py-2 rounded-xl text-xs font-semibold transition ${
              typeFilter === pill.id
                ? 'bg-blue-600 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-800'
            }`}
          >
            {pill.label}
          </button>
        ))}
      </div>

      {/* This Cycle vs. Last Cycle Strip */}
      <div className="grid grid-cols-2 gap-2.5">
        <div className="bg-white rounded-2xl p-3.5 border border-slate-200/80 shadow-2xs">
          <p className="text-[11px] font-medium text-slate-500">
            {typeFilter === 'income' ? 'Income vs Last Cycle' : 'vs Last Cycle'}
          </p>
          {cycleCompare.prevTotal === 0 ? (
            <p className="text-xs font-semibold text-slate-400 mt-1">No prior cycle data</p>
          ) : (
            <div className="mt-1 flex items-baseline gap-1.5 flex-wrap">
              <span
                className={`text-sm font-bold tabular-nums ${
                  typeFilter === 'income'
                    ? cycleCompare.diff >= 0
                      ? 'text-emerald-600'
                      : 'text-rose-500'
                    : cycleCompare.diff <= 0
                      ? 'text-emerald-600'
                      : 'text-rose-500'
                }`}
              >
                {formatCurrency(Math.abs(cycleCompare.diff), currency)}{' '}
                {cycleCompare.diff <= 0 ? 'less' : 'more'}
              </span>
              {cycleCompare.pctChange !== null && (
                <span className="text-[10px] font-semibold text-slate-400">
                  ({cycleCompare.diff > 0 ? '+' : ''}
                  {cycleCompare.pctChange}%)
                </span>
              )}
            </div>
          )}
        </div>

        <div className="bg-white rounded-2xl p-3.5 border border-slate-200/80 shadow-2xs">
          <p className="text-[11px] font-medium text-slate-500">
            {typeFilter === 'income' ? 'Daily Avg Income' : 'Daily Avg Spend'}
          </p>
          <p className="text-sm font-bold tabular-nums text-slate-800 mt-1">
            {formatCurrency(cycleCompare.dailyAvg, currency)}
            <span className="text-[11px] font-normal text-slate-400">/day</span>
          </p>
        </div>
      </div>

      {/* Category Breakdown Pie Chart */}
      <div className="bg-white rounded-3xl p-4 border border-slate-200/80 shadow-xs">
        <div className="flex items-center justify-between mb-2">
          <h2 className="text-xs font-bold text-slate-700 uppercase tracking-wider">
            {categoryData.targetType === 'income' ? 'Income by Category' : 'Spending by Category'}
          </h2>
          <span className="text-xs font-bold tabular-nums text-slate-800">
            {formatCurrency(categoryData.grandTotal, currency)}
          </span>
        </div>

        {categoryData.items.length === 0 ? (
          <p className="text-xs text-slate-400 text-center py-6">
            No {categoryData.targetType} data to chart yet.
          </p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-center">
            <div className="h-40 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={categoryData.items}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={38}
                    outerRadius={62}
                    paddingAngle={2}
                    stroke="none"
                  >
                    {categoryData.items.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(val) => formatCurrency(val, currency)}
                    contentStyle={{
                      backgroundColor: '#FFFFFF',
                      borderColor: '#E2E8F0',
                      borderRadius: '12px',
                      fontSize: '12px',
                      color: '#1E293B',
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>

            <div className="space-y-1.5 max-h-40 overflow-y-auto pr-1">
              {categoryData.items.map((c) => (
                <div key={c.name} className="flex items-center justify-between text-xs gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: c.color }}
                    />
                    <span className="text-slate-600 font-medium truncate">{c.name}</span>
                  </div>
                  <span className="text-slate-800 font-semibold tabular-nums shrink-0">
                    {c.pct}% • {formatCurrency(c.value, currency)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Transactions List */}
      <div className="space-y-2">
        {filtered.length === 0 ? (
          <div className="bg-white rounded-3xl p-8 text-center border border-slate-200/80">
            <p className="text-sm font-semibold text-slate-700">No transactions found</p>
            <p className="text-xs text-slate-400 mt-1">Tap + below to record one.</p>
          </div>
        ) : (
          filtered.map((tx) => {
            const Icon = getCategoryIcon(tx.category);
            const isIncome = tx.type === 'income' || tx.type === 'savings_withdrawal';
            return (
              <div
                key={tx.id}
                className="bg-white rounded-2xl p-3.5 border border-slate-200/80 shadow-2xs flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                      isIncome
                        ? 'bg-emerald-50 text-emerald-600'
                        : tx.type === 'savings_transfer'
                          ? 'bg-blue-50 text-blue-600'
                          : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-slate-800 truncate">{tx.description}</p>
                    <p className="text-[11px] text-slate-400">
                      {tx.category} • {formatDateDDMMYYYY(tx.date)}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <span
                    className={`text-xs font-bold tabular-nums mr-1 ${
                      isIncome ? 'text-emerald-600' : 'text-slate-800'
                    }`}
                  >
                    {isIncome ? '+' : '-'}
                    {formatCurrency(tx.amount, currency)}
                  </span>
                  <button
                    type="button"
                    onClick={() => onEditTx(tx)}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-blue-600 hover:bg-blue-50"
                    aria-label="Edit transaction"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteTransaction(tx.id)}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-rose-50"
                    aria-label="Delete transaction"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
