import React, { useState } from 'react';
import {
  Home,
  ArrowLeftRight,
  PieChart,
  Target,
  User,
  Plus,
  Bell,
  WifiOff,
  RefreshCw,
  X,
  AlertTriangle,
  CheckCircle2,
  Info,
} from 'lucide-react';
import { useFinance } from '../context/FinanceContext';

const NAV_ITEMS = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'transactions', label: 'Transactions', icon: ArrowLeftRight },
  { id: 'budgets', label: 'Budgets', icon: PieChart },
  { id: 'goals', label: 'Goals', icon: Target },
  { id: 'profile', label: 'Profile', icon: User },
];

export default function Layout({ activeTab, onTabChange, onOpenAddTx, children }) {
  const { isOnline, pendingSyncCount, isSyncing, isHydrating, syncNow, notifications, toast } =
    useFinance();
  const [showNotifs, setShowNotifs] = useState(false);

  return (
    <div className="min-h-screen bg-[#F2F5F2] flex justify-center">
      <div className="w-full max-w-md min-h-screen bg-[#FAFBF9] shadow-xl shadow-zinc-900/5 flex flex-col relative">
        {/* Top Header */}
        <header className="sticky top-0 z-30 bg-[#FAFBF9]/90 backdrop-blur-md border-b border-zinc-200/60 px-4 py-3 flex items-center justify-between relative overflow-hidden">
          {(isSyncing || isHydrating) && (
            <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-emerald-100 overflow-hidden">
              <div className="h-full w-full bg-emerald-600 animate-indeterminate" />
            </div>
          )}
          <div className="flex items-center gap-2.5">
            <img
              src="/icon.svg"
              alt="Project X"
              className="w-8 h-8 rounded-xl shadow-xs"
            />
            <div>
              <div className="flex items-center gap-2">
                <span className="font-display font-bold text-base text-[#11382B] tracking-tight">
                  Project X
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {!isOnline && (
              <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full bg-zinc-200 text-zinc-700 text-[11px] font-medium">
                <WifiOff className="w-3 h-3" /> Offline
              </span>
            )}
            {isOnline && pendingSyncCount > 0 && (
              <button
                type="button"
                onClick={syncNow}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800 text-[11px] font-semibold"
              >
                <RefreshCw className={`w-3 h-3 ${isSyncing ? 'animate-spin' : ''}`} />
                Sync ({pendingSyncCount})
              </button>
            )}
            <button
              type="button"
              onClick={() => setShowNotifs((v) => !v)}
              className="relative w-9 h-9 rounded-full bg-white border border-zinc-200/80 flex items-center justify-center text-zinc-700 hover:bg-zinc-50"
              aria-label="Notifications"
            >
              <Bell className="w-4 h-4" />
              {notifications.length > 0 && (
                <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-emerald-500 ring-2 ring-white" />
              )}
            </button>
          </div>
        </header>

        {/* Notifications Drawer */}
        {showNotifs && (
          <div className="absolute top-14 right-3 left-3 z-40 bg-white rounded-2xl shadow-xl border border-zinc-200 p-4">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-bold text-[#11382B]">Alerts & Reminders</h3>
              <button
                type="button"
                onClick={() => setShowNotifs(false)}
                className="text-zinc-400 hover:text-zinc-700"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            {notifications.length === 0 ? (
              <p className="text-xs text-zinc-500 py-3 text-center">You're all caught up!</p>
            ) : (
              <div className="space-y-2 max-h-64 overflow-y-auto">
                {notifications.map((n) => (
                  <div
                    key={n.id}
                    className="p-2.5 rounded-xl bg-zinc-50 border border-zinc-100 flex items-start gap-2.5"
                  >
                    {n.type === 'warning' ? (
                      <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                    ) : n.type === 'success' ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                    ) : (
                      <Info className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                    )}
                    <div>
                      <p className="text-xs font-semibold text-zinc-800">{n.title}</p>
                      <p className="text-[11px] text-zinc-500 mt-0.5">{n.body}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Toast Banner */}
        {toast && (
          <div className="fixed top-16 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-full bg-[#11382B] text-white text-xs font-semibold shadow-lg">
            {toast.message}
          </div>
        )}

        {/* Main Content */}
        <main key={activeTab} className="flex-1 px-4 pt-4 pb-28 overflow-y-auto animate-fade-up">
          {children}
        </main>

        {/* Floating Add Transaction Button */}
        <button
          type="button"
          onClick={() => onOpenAddTx('expense')}
          aria-label="Add Transaction"
          className="fixed bottom-20 right-5 sm:right-[calc(50%-13rem+1.25rem)] z-30 w-13 h-13 rounded-full bg-[#11382B] hover:bg-[#174a39] text-emerald-300 shadow-lg shadow-emerald-950/25 flex items-center justify-center transition active:scale-95"
        >
          <Plus className="w-6 h-6" />
        </button>

        {/* Bottom Navigation Bar */}
        <nav className="fixed bottom-0 w-full max-w-md z-30 bg-white/95 backdrop-blur-md border-t border-zinc-200/80 px-2 py-1.5 pb-safe flex items-center justify-around">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onTabChange(item.id)}
                className={`flex flex-col items-center gap-0.5 px-3 py-1.5 rounded-xl transition ${
                  active ? 'text-[#11382B]' : 'text-zinc-400 hover:text-zinc-600'
                }`}
              >
                <Icon className={`w-5 h-5 ${active ? 'stroke-[2.4]' : 'stroke-[1.8]'}`} />
                <span className={`text-[10px] ${active ? 'font-bold' : 'font-medium'}`}>
                  {item.label}
                </span>
              </button>
            );
          })}
        </nav>
      </div>
    </div>
  );
}
