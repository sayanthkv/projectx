import React, { useMemo, useState } from 'react';
import { Search, Pencil, Trash2 } from 'lucide-react';
import { useFinance } from '../context/FinanceContext';
import { formatCurrency, formatDateDDMMYYYY } from '../utils/format';
import { getCategoryIcon } from '../utils/icons';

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

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-bold text-[#0F1F2B]">Activity</h1>

      <div className="relative">
        <Search className="w-4 h-4 text-[#5EA3A3] absolute left-3.5 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search transactions..."
          className="w-full pl-10 pr-4 py-2.5 rounded-2xl bg-white border border-[#D9F1EF] text-sm text-[#0F1F2B] focus:outline-none focus:ring-2 focus:ring-[#5EA3A3]/30"
        />
      </div>

      <div className="grid grid-cols-3 gap-1.5 p-1 bg-[#D9F1EF]/60 rounded-2xl">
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
                ? 'bg-[#1F4D5A] text-white shadow-2xs'
                : 'text-[#1F4D5A]'
            }`}
          >
            {pill.label}
          </button>
        ))}
      </div>

      <div className="space-y-2">
        {filtered.length === 0 ? (
          <div className="bg-white rounded-3xl p-8 text-center border border-[#D9F1EF]">
            <p className="text-sm font-semibold text-[#0F1F2B]">No transactions found</p>
            <p className="text-xs text-[#5EA3A3] mt-1">Tap + below to record one.</p>
          </div>
        ) : (
          filtered.map((tx) => {
            const Icon = getCategoryIcon(tx.category);
            const isPositive = tx.type === 'income' || tx.type === 'savings_withdrawal';
            return (
              <div
                key={tx.id}
                className="bg-white rounded-2xl p-3.5 border border-[#D9F1EF] flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-[#D9F1EF]/70 text-[#1F4D5A] flex items-center justify-center shrink-0">
                    <Icon className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-[#0F1F2B] truncate">{tx.description}</p>
                    <p className="text-[11px] text-[#5EA3A3]">
                      {tx.category} • {formatDateDDMMYYYY(tx.date)}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <span
                    className={`text-xs font-bold tabular-nums mr-1 ${
                      isPositive ? 'text-[#1F4D5A]' : 'text-[#0F1F2B]'
                    }`}
                  >
                    {isPositive ? '+' : '-'}
                    {formatCurrency(tx.amount, currency)}
                  </span>
                  <button
                    type="button"
                    onClick={() => onEditTx(tx)}
                    className="p-1.5 rounded-lg text-[#5EA3A3] hover:text-[#1F4D5A] hover:bg-[#D9F1EF]/50"
                    aria-label="Edit transaction"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteTransaction(tx.id)}
                    className="p-1.5 rounded-lg text-[#5EA3A3] hover:text-rose-600 hover:bg-rose-50"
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
