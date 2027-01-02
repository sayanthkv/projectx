import React, { useMemo, useState } from 'react';
import { Search, Pencil, Trash2 } from 'lucide-react';
import { ResponsiveContainer, PieChart, Pie, Cell, Tooltip } from 'recharts';
import { useFinance } from '../context/FinanceContext';
import { formatCurrency, formatDateDDMMYYYY } from '../utils/format';
import { getCategoryIcon } from '../utils/icons';

const MINIMAL_CHART_COLORS = [
  '#5B7083',
  '#7C90A0',
  '#94A3B8',
  '#8FA39B',
  '#A59CB0',
  '#B59E9A',
  '#8E9AAF',
  '#A9B4C2',
  '#99A89E',
  '#CBD5E1',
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
          color: MINIMAL_CHART_COLORS[idx % MINIMAL_CHART_COLORS.length],
        })),
    };
  }, [filtered, typeFilter]);

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-bold text-slate-700">Activity</h1>

      <div className="relative">
        <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search transactions..."
          className="w-full pl-10 pr-4 py-2.5 rounded-2xl bg-[#FBFBF9] border border-slate-200/80 text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-slate-300"
        />
      </div>

      <div className="grid grid-cols-3 gap-1.5 p-1 bg-slate-200/50 rounded-2xl">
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
                ? 'bg-[#5B7083] text-[#FBFBF9] shadow-2xs'
                : 'text-slate-600'
            }`}
          >
            {pill.label}
          </button>
        ))}
      </div>

      {/* Category Breakdown Pie Chart */}
      <div className="bg-[#FBFBF9] rounded-3xl p-4 border border-slate-200/80">
        <div className="flex items-center justify-between mb-2">
          <h2 className="text-xs font-bold text-slate-700 uppercase tracking-wider">
            {categoryData.targetType === 'income' ? 'Income by Category' : 'Spending by Category'}
          </h2>
          <span className="text-xs font-bold tabular-nums text-slate-600">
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
                      backgroundColor: '#FBFBF9',
                      borderColor: '#E2E8F0',
                      borderRadius: '12px',
                      fontSize: '12px',
                      color: '#475569',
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
                  <span className="text-slate-700 font-semibold tabular-nums shrink-0">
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
          <div className="bg-[#FBFBF9] rounded-3xl p-8 text-center border border-slate-200/80">
            <p className="text-sm font-semibold text-slate-700">No transactions found</p>
            <p className="text-xs text-slate-400 mt-1">Tap + below to record one.</p>
          </div>
        ) : (
          filtered.map((tx) => {
            const Icon = getCategoryIcon(tx.category);
            const isPositive = tx.type === 'income' || tx.type === 'savings_withdrawal';
            return (
              <div
                key={tx.id}
                className="bg-[#FBFBF9] rounded-2xl p-3.5 border border-slate-200/80 flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-slate-200/60 text-slate-600 flex items-center justify-center shrink-0">
                    <Icon className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-slate-700 truncate">{tx.description}</p>
                    <p className="text-[11px] text-slate-400">
                      {tx.category} • {formatDateDDMMYYYY(tx.date)}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <span
                    className={`text-xs font-bold tabular-nums mr-1 ${
                      isPositive ? 'text-slate-600' : 'text-slate-700'
                    }`}
                  >
                    {isPositive ? '+' : '-'}
                    {formatCurrency(tx.amount, currency)}
                  </span>
                  <button
                    type="button"
                    onClick={() => onEditTx(tx)}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200/50"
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
