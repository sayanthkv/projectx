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
  { id: 'transactions', label: 'Activity', icon: ArrowLeftRight },
  { id: 'budgets', label: 'Budgets', icon: PieChart },
  { id: 'goals', label: 'Goals', icon: Target },
  { id: 'profile', label: 'Profile', icon: User },
];

export default function Layout({ activeTab, onTabChange, onOpenAddTx, children }) {
  const { isOnline, pendingSyncCount, isSyncing, isHydrating, syncNow, notifications, toast } =
    useFinance();
  const [showNotifs, setShowNotifs] = useState(false);

  return (
    <div className="min-h-screen bg-[#F1F5F9] flex justify-center">
      <div className="w-full max-w-md min-h-screen bg-[#F8FAFC] shadow-xl shadow-slate-900/5 flex flex-col relative">
        {/* Light Glass Top Header */}
        <header className="sticky top-0 z-30 bg-white/85 backdrop-blur-lg border-b border-slate-200/70 px-4 py-3 flex items-center justify-between relative overflow-hidden">
          {(isSyncing || isHydrating) && (
            <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-teal-100 overflow-hidden">
              <div className="h-full w-full bg-teal-500 animate-indeterminate" />
            </div>
          )}
          <div className="flex items-center gap-2.5">
            <img
              src="/icon-192.png"
              alt="Project X"
              className="w-8 h-8 rounded-xl shadow-xs"
            />
            <span className="font-display font-bold text-base text-slate-900 tracking-tight">
              Project X
            </span>
          </div>

          <div className="flex items-center gap-2">
            {!isOnline && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-slate-100 text-slate-600 text-[11px] font-medium">
                <WifiOff className="w-3 h-3" /> Offline
              </span>
            )}
            {isOnline && pendingSyncCount > 0 && (
              <button
                type="button"
                onClick={syncNow}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-teal-50 text-teal-700 border border-teal-200 text-[11px] font-semibold"
              >
                <RefreshCw className={`w-3 h-3 ${isSyncing ? 'animate-spin' : ''}`} />
                Sync ({pendingSyncCount})
              </button>
            )}
            <button
              type="button"
              onClick={() => setShowNotifs((v) => !v)}
              className="relative w-9 h-9 rounded-full bg-slate-50 border border-slate-200/80 flex items-center justify-center text-slate-600 hover:bg-slate-100 transition"
              aria-label="Notifications"
            >
              <Bell className="w-4 h-4" />
              {notifications.length > 0 && (
                <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-teal-500 ring-2 ring-white" />
              )}
            </button>
          </div>
        </header>

        {/* Notifications Drawer */}
        {showNotifs && (
          <div className="absolute top-14 right-3 left-3 z-40 bg-white rounded-2xl shadow-xl border border-slate-200 p-4 animate-fade-up">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-bold text-slate-900">Alerts & Reminders</h3>
              <button
                type="button"
                onClick={() => setShowNotifs(false)}
                className="text-slate-400 hover:text-slate-700"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            {notifications.length === 0 ? (
              <p className="text-xs text-slate-500 py-3 text-center">You're all caught up!</p>
            ) : (
              <div className="space-y-2 max-h-64 overflow-y-auto">
                {notifications.map((n) => (
                  <div
                    key={n.id}
                    className="p-2.5 rounded-xl bg-slate-50 border border-slate-100 flex items-start gap-2.5"
                  >
                    {n.type === 'warning' ? (
                      <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                    ) : n.type === 'success' ? (
                      <CheckCircle2 className="w-4 h-4 text-teal-600 shrink-0 mt-0.5" />
                    ) : (
                      <Info className="w-4 h-4 text-teal-600 shrink-0 mt-0.5" />
                    )}
                    <div>
                      <p className="text-xs font-semibold text-slate-800">{n.title}</p>
                      <p className="text-[11px] text-slate-500 mt-0.5">{n.body}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Toast Banner */}
        {toast && (
          <div
            className={`fixed top-16 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-full text-xs font-semibold shadow-lg ${
              toast.type === 'error'
                ? 'bg-rose-600 text-white'
                : 'bg-slate-900 text-white'
            }`}
          >
            {toast.message}
          </div>
        )}

        {/* Main Content */}
        <main key={activeTab} className="flex-1 px-4 pt-4 pb-32 overflow-y-auto animate-fade-up">
          {children}
        </main>

        {/* Floating Add Transaction Button */}
        <button
          type="button"
          onClick={() => onOpenAddTx('expense')}
          aria-label="Add Transaction"
          className="fixed bottom-22 right-5 sm:right-[calc(50%-13rem+1.25rem)] z-30 w-12 h-12 rounded-2xl bg-teal-600 hover:bg-teal-700 text-white shadow-lg shadow-teal-600/30 flex items-center justify-center transition active:scale-95"
        >
          <Plus className="w-6 h-6" />
        </button>

        {/* Floating Pill Bottom Navigation Bar */}
        <div className="fixed bottom-3 left-0 right-0 z-30 flex justify-center px-3 pointer-events-none pb-safe">
          <nav className="pointer-events-auto w-full max-w-[26rem] bg-white/92 backdrop-blur-xl border border-slate-200/80 shadow-xl shadow-slate-900/10 rounded-3xl px-2 py-1.5 flex items-center justify-between">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onTabChange(item.id)}
                  className={`flex-1 flex flex-col items-center gap-0.5 py-1.5 rounded-2xl transition ${
                    active
                      ? 'bg-teal-50 text-teal-700'
                      : 'text-slate-400 hover:text-slate-600'
                  }`}
                >
                  <Icon className={`w-4.5 h-4.5 ${active ? 'stroke-[2.3]' : 'stroke-[1.8]'}`} />
                  <span className={`text-[10px] ${active ? 'font-bold' : 'font-medium'}`}>
                    {item.label}
                  </span>
                </button>
              );
            })}
          </nav>
        </div>
      </div>
    </div>
  );
}
