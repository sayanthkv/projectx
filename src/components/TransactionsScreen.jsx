import React, { useMemo, useState } from 'react';
import { Search, Pencil, Trash2, Filter } from 'lucide-react';
import { useFinance } from '../context/FinanceContext';
import { formatCurrency, formatDateDDMMYYYY, toISODate, addDaysISO } from '../utils/format';
import { getCategoryIcon } from '../utils/icons';

export default function TransactionsScreen({ onEditTx }) {
  const { state, deleteTransaction, allExpenseCategories } = useFinance();
  const currency = state.profile.currency || 'INR';

  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('all'); // 'all' | 'expense' | 'income' | 'savings'
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [dateFilter, setDateFilter] = useState('all'); // 'all' | 'today' | 'week' | 'month'

  const allCategories = useMemo(() => {
    const set = new Set(allExpenseCategories);
    for (const tx of state.transactions) {
      if (tx.category) set.add(tx.category);
    }
    return Array.from(set);
  }, [allExpenseCategories, state.transactions]);

  const filtered = useMemo(() => {
    const today = toISODate(new Date());
    const weekAgo = addDaysISO(today, -6);
    const monthPrefix = today.slice(0, 7);

    return state.transactions.filter((tx) => {
      if (typeFilter === 'expense' && tx.type !== 'expense') return false;
      if (typeFilter === 'income' && tx.type !== 'income') return false;
      if (
        typeFilter === 'savings' &&
        tx.type !== 'savings_transfer' &&
        tx.type !== 'savings_withdrawal'
      ) {
        return false;
      }

      if (categoryFilter !== 'all' && tx.category !== categoryFilter) return false;

      const d = tx.date?.slice(0, 10) || '';
      if (dateFilter === 'today' && d !== today) return false;
      if (dateFilter === 'week' && (d < weekAgo || d > today)) return false;
      if (dateFilter === 'month' && !d.startsWith(monthPrefix)) return false;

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
  }, [state.transactions, typeFilter, categoryFilter, dateFilter, search]);

  const summary = useMemo(() => {
    let inflow = 0;
    let outflow = 0;
    for (const tx of filtered) {
      if (tx.type === 'income') inflow += Number(tx.amount) || 0;
      else if (tx.type === 'expense') outflow += Number(tx.amount) || 0;
    }
    return { inflow, outflow };
  }, [filtered]);

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-bold text-orange-900">Transactions</h1>
        <p className="text-xs text-slate-500">Search, filter, and manage every record.</p>
      </div>

      {/* Search */}
      <div className="relative">
        <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search description, category, notes..."
          className="w-full pl-10 pr-4 py-2.5 rounded-2xl bg-[#FFFDFB] border border-orange-100/80 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500/30"
        />
      </div>

      {/* Type Filter Pills */}
      <div className="flex gap-1.5 overflow-x-auto no-scrollbar">
        {[
          { id: 'all', label: 'All' },
          { id: 'expense', label: 'Expenses' },
          { id: 'income', label: 'Income' },
          { id: 'savings', label: 'Savings' },
        ].map((pill) => (
          <button
            key={pill.id}
            type="button"
            onClick={() => setTypeFilter(pill.id)}
            className={`px-3.5 py-1.5 rounded-full text-xs font-semibold shrink-0 transition ${
              typeFilter === pill.id
                ? 'bg-orange-600 text-white'
                : 'bg-[#FFFDFB] border border-orange-100 text-slate-600'
            }`}
          >
            {pill.label}
          </button>
        ))}
      </div>

      {/* Date & Category Selectors */}
      <div className="grid grid-cols-2 gap-2">
        <div className="relative">
          <Filter className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <select
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
            className="w-full pl-8 pr-3 py-2 rounded-xl bg-[#FFFDFB] border border-orange-100 text-xs font-medium text-slate-600 focus:outline-none"
          >
            <option value="all">All Dates</option>
            <option value="today">Today</option>
            <option value="week">Last 7 Days</option>
            <option value="month">This Month</option>
          </select>
        </div>

        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="w-full px-3 py-2 rounded-xl bg-[#FFFDFB] border border-orange-100 text-xs font-medium text-slate-600 focus:outline-none"
        >
          <option value="all">All Categories</option>
          {allCategories.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      </div>

      {/* Summary Strip */}
      <div className="grid grid-cols-2 gap-2">
        <div className="p-3 rounded-2xl bg-orange-50/80 border border-amber-100">
          <p className="text-[11px] text-orange-800 font-medium">Filtered Income</p>
          <p className="text-sm font-bold tabular-nums text-amber-900 mt-0.5">
            +{formatCurrency(summary.inflow, currency)}
          </p>
        </div>
        <div className="p-3 rounded-2xl bg-[#FFFDFB] border border-orange-100/70">
          <p className="text-[11px] text-slate-500 font-medium">Filtered Expenses</p>
          <p className="text-sm font-bold tabular-nums text-orange-900 mt-0.5">
            -{formatCurrency(summary.outflow, currency)}
          </p>
        </div>
      </div>

      {/* Transaction List */}
      <div className="space-y-2">
        {filtered.length === 0 ? (
          <div className="bg-[#FFFDFB] rounded-3xl p-8 text-center border border-orange-100/70">
            <p className="text-sm font-semibold text-slate-600">No matching transactions</p>
            <p className="text-xs text-slate-400 mt-1">Try adjusting your filters or search term.</p>
          </div>
        ) : (
          filtered.map((tx) => {
            const Icon = getCategoryIcon(tx.category);
            const isPositive = tx.type === 'income' || tx.type === 'savings_withdrawal';
            const isTransfer =
              tx.type === 'savings_transfer' || tx.type === 'savings_withdrawal';

            return (
              <div
                key={tx.id}
                className="bg-[#FFFDFB] rounded-2xl p-3.5 border border-orange-100/70 shadow-2xs flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                      tx.type === 'income'
                        ? 'bg-orange-50 text-orange-700'
                        : isTransfer
                          ? 'bg-orange-50 text-orange-800'
                          : 'bg-orange-50/80 text-slate-600'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-orange-900 truncate">{tx.description}</p>
                    <p className="text-[11px] text-slate-500">
                      {tx.category} • {formatDateDDMMYYYY(tx.date)}
                    </p>
                    {tx.notes && (
                      <p className="text-[10px] text-slate-400 truncate mt-0.5">{tx.notes}</p>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <div className="text-right">
                    <p
                      className={`text-xs font-bold tabular-nums ${
                        tx.type === 'income'
                          ? 'text-orange-700'
                          : isTransfer
                            ? 'text-orange-700'
                            : 'text-orange-900'
                      }`}
                    >
                      {isPositive ? '+' : '-'}
                      {formatCurrency(tx.amount, currency)}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => onEditTx(tx)}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-orange-900 hover:bg-orange-50/80"
                    aria-label="Edit transaction"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteTransaction(tx.id)}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50"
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
