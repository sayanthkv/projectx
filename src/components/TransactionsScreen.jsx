import React, { useMemo, useState } from 'react';
import { Search, Pencil, Trash2, Users, CheckCircle2 } from 'lucide-react';
import { ResponsiveContainer, PieChart, Pie, Cell, Tooltip } from 'recharts';
import { useFinance } from '../context/FinanceContext';
import { formatCurrency, formatDateDDMMYYYY } from '../utils/format';
import { calculateCycleComparison } from '../utils/finance';
import { getCategoryIcon } from '../utils/icons';

const CHART_COLORS = [
  '#0284C7', // steel sky
  '#059669', // jade green
  '#D97706', // amber gold
  '#E11D48', // crimson rose
  '#18181B', // obsidian
  '#0D9488', // sea teal
  '#EA580C', // warm rust
  '#6366F1', // slate violet
  '#65A30D', // olive
  '#71717A', // zinc
];

export default function TransactionsScreen({ onEditTx }) {
  const { state, deleteTransaction, settleLentRecord, deleteLentRecord } = useFinance();
  const currency = state.profile.currency || 'INR';

  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('all'); // 'all' | 'expense' | 'income' | 'owed'

  const unsettledLent = useMemo(
    () => (state.lent_records || []).filter((r) => !r.is_settled),
    [state.lent_records]
  );

  const totalOwedToMe = useMemo(
    () => unsettledLent.reduce((sum, r) => sum + (Number(r.amount) || 0), 0),
    [unsettledLent]
  );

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
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold text-zinc-900">Activity</h1>
        {totalOwedToMe > 0 && (
          <button
            type="button"
            onClick={() => setTypeFilter('owed')}
            className="px-3 py-1 rounded-full bg-amber-50 text-amber-700 border border-amber-200 text-[11px] font-semibold flex items-center gap-1"
          >
            <Users className="w-3 h-3" /> Owed: {formatCurrency(totalOwedToMe, currency)}
          </button>
        )}
      </div>

      <div className="relative">
        <Search className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search transactions..."
          className="w-full pl-10 pr-4 py-2.5 rounded-2xl bg-white border border-zinc-200/80 shadow-xs text-sm text-zinc-900 focus:outline-none focus:ring-2 focus:ring-zinc-900/20"
        />
      </div>

      <div className="grid grid-cols-4 gap-1 p-1 bg-zinc-200/60 rounded-2xl">
        {[
          { id: 'all', label: 'All' },
          { id: 'expense', label: 'Expenses' },
          { id: 'income', label: 'Income' },
          { id: 'owed', label: `Owed${unsettledLent.length ? ` (${unsettledLent.length})` : ''}` },
        ].map((pill) => (
          <button
            key={pill.id}
            type="button"
            onClick={() => setTypeFilter(pill.id)}
            className={`py-2 rounded-xl text-[11px] font-semibold transition ${
              typeFilter === pill.id
                ? 'bg-zinc-950 text-white shadow-xs'
                : 'text-zinc-600 hover:text-zinc-900'
            }`}
          >
            {pill.label}
          </button>
        ))}
      </div>

      {typeFilter === 'owed' ? (
        <div className="space-y-2.5">
          {unsettledLent.length === 0 ? (
            <div className="bg-white rounded-3xl p-8 text-center border border-zinc-200/80 shadow-xs">
              <p className="text-sm font-semibold text-zinc-800">Nobody owes you right now</p>
              <p className="text-xs text-zinc-400 mt-1">
                Turn on "Friend owes me / Split bill" when adding an expense to track it here.
              </p>
            </div>
          ) : (
            unsettledLent.map((item) => (
              <div
                key={item.id}
                className="bg-white rounded-2xl p-3.5 border border-zinc-200/80 shadow-xs flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
                    <Users className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-zinc-900 truncate">
                      {item.person_name} owes you
                    </p>
                    <p className="text-[11px] text-zinc-400 truncate">
                      {item.description} • {formatDateDDMMYYYY(item.date)}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <span className="text-xs font-bold tabular-nums text-amber-700 mr-1">
                    {formatCurrency(item.amount, currency)}
                  </span>
                  <button
                    type="button"
                    onClick={() => settleLentRecord(item.id)}
                    className="px-2.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-semibold flex items-center gap-1"
                  >
                    <CheckCircle2 className="w-3 h-3" /> Paid
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteLentRecord(item.id)}
                    className="p-1.5 rounded-lg text-zinc-400 hover:text-rose-600"
                    aria-label="Delete owed record"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      ) : (
        <>
          {/* This Cycle vs. Last Cycle Strip */}
          <div className="grid grid-cols-2 gap-2.5">
            <div className="bg-white rounded-2xl p-3.5 border border-zinc-200/80 shadow-xs">
              <p className="text-[11px] font-medium text-zinc-500">
                {typeFilter === 'income' ? 'Income vs Last Cycle' : 'vs Last Cycle'}
              </p>
              {cycleCompare.prevTotal === 0 ? (
                <p className="text-xs font-semibold text-zinc-400 mt-1">No prior cycle data</p>
              ) : (
                <div className="mt-1 flex items-baseline gap-1.5 flex-wrap">
                  <span
                    className={`text-sm font-bold tabular-nums ${
                      typeFilter === 'income'
                        ? cycleCompare.diff >= 0
                          ? 'text-emerald-600'
                          : 'text-rose-600'
                        : cycleCompare.diff <= 0
                          ? 'text-emerald-600'
                          : 'text-rose-600'
                    }`}
                  >
                    {formatCurrency(Math.abs(cycleCompare.diff), currency)}{' '}
                    {cycleCompare.diff <= 0 ? 'less' : 'more'}
                  </span>
                  {cycleCompare.pctChange !== null && (
                    <span className="text-[10px] font-semibold text-zinc-400">
                      ({cycleCompare.diff > 0 ? '+' : ''}
                      {cycleCompare.pctChange}%)
                    </span>
                  )}
                </div>
              )}
            </div>

            <div className="bg-white rounded-2xl p-3.5 border border-zinc-200/80 shadow-xs">
              <p className="text-[11px] font-medium text-zinc-500">
                {typeFilter === 'income' ? 'Daily Avg Income' : 'Daily Avg Spend'}
              </p>
              <p className="text-sm font-bold tabular-nums text-zinc-900 mt-1">
                {formatCurrency(cycleCompare.dailyAvg, currency)}
                <span className="text-[11px] font-normal text-zinc-400">/day</span>
              </p>
            </div>
          </div>

          {/* Category Breakdown Pie Chart */}
          <div className="bg-white rounded-3xl p-4 border border-zinc-200/80 shadow-xs">
            <div className="flex items-center justify-between mb-2">
              <h2 className="text-xs font-bold text-zinc-700 uppercase tracking-wider">
                {categoryData.targetType === 'income' ? 'Income by Category' : 'Spending by Category'}
              </h2>
              <span className="text-xs font-bold tabular-nums text-zinc-900">
                {formatCurrency(categoryData.grandTotal, currency)}
              </span>
            </div>

            {categoryData.items.length === 0 ? (
              <p className="text-xs text-zinc-400 text-center py-6">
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
                          color: '#0F172A',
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
                        <span className="text-zinc-600 font-medium truncate">{c.name}</span>
                      </div>
                      <span className="text-zinc-900 font-semibold tabular-nums shrink-0">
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
              <div className="bg-white rounded-3xl p-8 text-center border border-zinc-200/80 shadow-xs">
                <p className="text-sm font-semibold text-zinc-800">No transactions found</p>
                <p className="text-xs text-zinc-400 mt-1">Tap + below to record one.</p>
              </div>
            ) : (
              filtered.map((tx) => {
                const Icon = getCategoryIcon(tx.category);
                const isIncome = tx.type === 'income' || tx.type === 'savings_withdrawal';
                return (
                  <div
                    key={tx.id}
                    className="bg-white rounded-2xl p-3.5 border border-zinc-200/80 shadow-xs flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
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
                        <p className="text-xs font-bold text-zinc-900 truncate">{tx.description}</p>
                        <p className="text-[11px] text-zinc-400">
                          {tx.category} • {formatDateDDMMYYYY(tx.date)}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <span
                        className={`text-xs font-bold tabular-nums mr-1 ${
                          isIncome
                            ? 'text-emerald-600'
                            : tx.type === 'savings_transfer'
                              ? 'text-sky-600'
                              : 'text-rose-600'
                        }`}
                      >
                        {isIncome ? '+' : '-'}
                        {formatCurrency(tx.amount, currency)}
                      </span>
                      <button
                        type="button"
                        onClick={() => onEditTx(tx)}
                        className="p-1.5 rounded-lg text-zinc-400 hover:text-zinc-900 hover:bg-zinc-100"
                        aria-label="Edit transaction"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteTransaction(tx.id)}
                        className="p-1.5 rounded-lg text-zinc-400 hover:text-rose-600 hover:bg-rose-50"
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
        </>
      )}
    </div>
  );
}
