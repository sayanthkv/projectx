import React, { useMemo } from 'react';
import { PiggyBank, CheckCircle2, AlertCircle, Calendar, ArrowRight } from 'lucide-react';
import { useFinance } from '../context/FinanceContext';
import { formatCurrency, formatDateDDMMYYYY } from '../utils/format';
import { calculateDailySavings } from '../utils/finance';

export default function SavingsScreen({ onNavigate, onOpenAddTx }) {
  const { state } = useFinance();
  const currency = state.profile.currency || 'INR';

  const dailySavings = useMemo(
    () => calculateDailySavings(state.profile, state.transactions, new Date()),
    [state.profile, state.transactions]
  );

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-[#0F1F2B]">Daily Limit Savings</h1>
          <p className="text-xs text-[#5EA3A3]">
            Unspent money when you stay under your daily limit
          </p>
        </div>
        <span className="px-2.5 py-1 rounded-full bg-[#D9F1EF] text-[#1F4D5A] text-[11px] font-semibold flex items-center gap-1">
          <Calendar className="w-3 h-3" />
          {dailySavings.daysUnderLimit}/{dailySavings.totalElapsedDays}d
        </span>
      </div>

      {/* Hero Savings Card */}
      <div className="rounded-3xl bg-gradient-to-br from-[#D9F1EF] via-[#F4FBFA] to-white p-5 border border-[#5EA3A3]/30 shadow-xs">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-[#1F4D5A]">
            Saved from Daily Limit (This Cycle)
          </span>
          <span className="w-8 h-8 rounded-full bg-[#1F4D5A] text-white flex items-center justify-center">
            <PiggyBank className="w-4 h-4" />
          </span>
        </div>

        <p className="text-3xl font-extrabold tracking-tight tabular-nums text-[#0F1F2B] mt-1.5">
          {formatCurrency(dailySavings.totalSaved, currency)}
        </p>

        <div className="grid grid-cols-2 gap-3 mt-4 pt-3.5 border-t border-[#5EA3A3]/25">
          <div>
            <p className="text-[11px] text-[#1F4D5A]/80">Past Days Saved</p>
            <p className="text-sm font-bold tabular-nums text-[#0F1F2B] mt-0.5">
              {formatCurrency(dailySavings.completedDaysSaved, currency)}
            </p>
          </div>
          <div>
            <p className="text-[11px] text-[#1F4D5A]/80">Today's Unspent Limit</p>
            <p className="text-sm font-bold tabular-nums text-[#1F4D5A] mt-0.5">
              {formatCurrency(dailySavings.todaySaved, currency)}
            </p>
          </div>
        </div>
      </div>

      {dailySavings.dailyBudget <= 0 ? (
        <div className="bg-white rounded-3xl p-6 border border-[#D9F1EF] text-center space-y-3">
          <p className="text-sm font-bold text-[#0F1F2B]">Set a Daily Budget First</p>
          <p className="text-xs text-[#5EA3A3]">
            Add your daily spending limit in Settings so Project X can track how much you save each day.
          </p>
          <button
            type="button"
            onClick={() => onNavigate('profile')}
            className="px-4 py-2.5 rounded-full bg-[#1F4D5A] text-white text-xs font-semibold inline-flex items-center gap-1.5"
          >
            Go to Settings <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      ) : (
        <>
          {dailySavings.totalSaved > 0 && state.savings_goals.length > 0 && (
            <button
              type="button"
              onClick={() => onOpenAddTx('savings_transfer')}
              className="w-full py-3 px-4 rounded-2xl bg-[#1F4D5A] hover:bg-[#0F1F2B] text-white text-xs font-semibold flex items-center justify-center gap-2 transition"
            >
              <PiggyBank className="w-4 h-4" />
              Move Daily Savings into a Goal
            </button>
          )}

          {/* Day-by-Day Breakdown */}
          <div className="bg-white rounded-3xl p-4.5 border border-[#D9F1EF]">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-sm font-bold text-[#0F1F2B]">Daily Breakdown</h2>
              <span className="text-[11px] font-semibold text-[#5EA3A3]">
                Limit: {formatCurrency(dailySavings.dailyBudget, currency)}/day
              </span>
            </div>

            <div className="divide-y divide-[#D9F1EF]/70">
              {dailySavings.days.map((day) => (
                <div key={day.date} className="py-2.5 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div
                      className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
                        day.underLimit
                          ? 'bg-[#D9F1EF] text-[#1F4D5A]'
                          : 'bg-rose-50 text-rose-500'
                      }`}
                    >
                      {day.underLimit ? (
                        <CheckCircle2 className="w-4 h-4" />
                      ) : (
                        <AlertCircle className="w-4 h-4" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-[#0F1F2B]">
                        {day.isToday ? 'Today' : formatDateDDMMYYYY(day.date)}
                      </p>
                      <p className="text-[11px] text-[#5EA3A3]">
                        Spent {formatCurrency(day.spent, currency)}
                      </p>
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    {day.saved > 0 ? (
                      <span className="px-2.5 py-1 rounded-full bg-[#D9F1EF]/80 text-[#1F4D5A] text-xs font-bold tabular-nums">
                        +{formatCurrency(day.saved, currency)} saved
                      </span>
                    ) : day.overspent > 0 ? (
                      <span className="px-2.5 py-1 rounded-full bg-rose-50 text-rose-600 text-[11px] font-semibold tabular-nums">
                        -{formatCurrency(day.overspent, currency)} over
                      </span>
                    ) : (
                      <span className="text-[11px] text-[#5EA3A3] font-medium">Exact limit</span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
