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
import WormLoader from './WormLoader';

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
  const [hoveredIdx, setHoveredIdx] = useState(null);

  return (
    <div className="min-h-screen bg-[#E6ECFF] flex justify-center overflow-x-hidden">
      <div className="w-full max-w-md min-h-screen bg-[#F0F4FF] sm:shadow-xl sm:shadow-slate-900/5 flex flex-col relative overflow-x-hidden">
        {/* Light Glass Top Header */}
        <header className="sticky top-0 z-30 bg-[#FAF9FF]/85 backdrop-blur-lg border-b border-slate-200/70 px-3.5 sm:px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <img
              src="/icon-192.png"
              alt="Project X"
              className="w-8 h-8 rounded-xl shadow-xs"
            />
            <span className="font-display font-bold text-base text-indigo-900 tracking-tight">
              Project X
            </span>
          </div>

          <div className="flex items-center gap-2">
            {(isSyncing || isHydrating) && (
              <div className="px-2 py-1 rounded-full bg-indigo-50 border border-indigo-100 flex items-center">
                <WormLoader compact />
              </div>
            )}
            {!isOnline && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-slate-100 text-slate-600 text-[11px] font-medium">
                <WifiOff className="w-3 h-3" /> Offline
              </span>
            )}
            {isOnline && pendingSyncCount > 0 && (
              <button
                type="button"
                onClick={syncNow}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200 text-[11px] font-semibold"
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
                <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-indigo-500 ring-2 ring-white" />
              )}
            </button>
          </div>
        </header>

        {/* Notifications Drawer */}
        {showNotifs && (
          <div className="absolute top-14 right-3 left-3 z-40 bg-[#FAF9FF] rounded-2xl shadow-xl border border-slate-200 p-4 animate-fade-up">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-bold text-indigo-900">Alerts & Reminders</h3>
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
                      <CheckCircle2 className="w-4 h-4 text-indigo-600 shrink-0 mt-0.5" />
                    ) : (
                      <Info className="w-4 h-4 text-indigo-600 shrink-0 mt-0.5" />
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
            className={`fixed top-16 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-full text-xs font-semibold shadow-lg max-w-[90vw] truncate ${
              toast.type === 'error'
                ? 'bg-rose-600 text-white'
                : 'bg-indigo-600 text-white'
            }`}
          >
            {toast.message}
          </div>
        )}

        {/* Main Content */}
        <main key={activeTab} className="flex-1 px-3.5 sm:px-4 pt-4 pb-32 overflow-y-auto animate-fade-up">
          {children}
        </main>

        {/* Floating Add Transaction Button */}
        <button
          type="button"
          onClick={() => onOpenAddTx('expense')}
          aria-label="Add Transaction"
          className="fixed bottom-24 right-4 sm:right-[calc(50%-13rem+1.25rem)] z-30 w-12 h-12 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white shadow-lg shadow-indigo-600/30 flex items-center justify-center transition-transform duration-200 hover:scale-110 active:scale-95"
        >
          <Plus className="w-6 h-6" />
        </button>

        {/* Bubble Pop + Dock Magnify Floating Navbar */}
        <div className="fixed bottom-3 left-0 right-0 z-30 flex justify-center px-3 pointer-events-none pb-safe">
          <nav
            onMouseLeave={() => setHoveredIdx(null)}
            className="pointer-events-auto w-full max-w-[26rem] bg-[#FAF9FF]/92 backdrop-blur-xl border border-slate-200/80 shadow-xl shadow-slate-900/10 rounded-full px-2 py-1.5 flex items-center justify-around"
          >
            {NAV_ITEMS.map((item, idx) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              const dist = hoveredIdx === null ? 99 : Math.abs(hoveredIdx - idx);
              const magnifyClass =
                dist === 0
                  ? 'scale-125 -translate-y-1.5'
                  : dist === 1
                    ? 'scale-110 -translate-y-0.5'
                    : 'scale-100';

              return (
                <button
                  key={item.id}
                  type="button"
                  onMouseEnter={() => setHoveredIdx(idx)}
                  onTouchStart={() => setHoveredIdx(idx)}
                  onTouchEnd={() => setTimeout(() => setHoveredIdx(null), 180)}
                  onClick={() => onTabChange(item.id)}
                  className={`relative flex-1 flex flex-col items-center justify-center py-1 transition-all duration-200 ease-out ${magnifyClass}`}
                >
                  <div
                    className={`w-10 h-10 rounded-full flex items-center justify-center transition-all duration-200 ${
                      active
                        ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/35 animate-bubble-pop'
                        : 'text-slate-400 hover:text-indigo-600 hover:bg-indigo-50/70'
                    }`}
                  >
                    <Icon className={`w-4.5 h-4.5 ${active ? 'stroke-[2.3]' : 'stroke-[1.9]'}`} />
                  </div>
                  <span
                    className={`text-[10px] mt-0.5 transition-colors ${
                      active ? 'font-bold text-indigo-700' : 'font-medium text-slate-400'
                    }`}
                  >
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
