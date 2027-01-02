import React, { useState } from 'react';
import {
  Home,
  ArrowLeftRight,
  PiggyBank,
  Target,
  SlidersHorizontal,
  Plus,
  WifiOff,
  RefreshCw,
} from 'lucide-react';
import { useFinance } from '../context/FinanceContext';
import WormLoader from './WormLoader';

const NAV_ITEMS = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'transactions', label: 'Activity', icon: ArrowLeftRight },
  { id: 'savings', label: 'Reserve', icon: PiggyBank },
  { id: 'goals', label: 'Goals', icon: Target },
  { id: 'profile', label: 'Settings', icon: SlidersHorizontal },
];

export default function Layout({ activeTab, onTabChange, onOpenAddTx, children }) {
  const { isOnline, pendingSyncCount, isSyncing, isHydrating, syncNow, toast } =
    useFinance();
  const [hoveredIdx, setHoveredIdx] = useState(null);

  return (
    <div className="min-h-screen bg-[#EAECE9] flex justify-center overflow-x-hidden">
      <div className="w-full max-w-md min-h-screen bg-[#F3F4F2] sm:shadow-xl sm:shadow-slate-500/5 flex flex-col relative overflow-x-hidden">
        {/* Minimal Header */}
        <header className="sticky top-0 z-30 bg-[#F3F4F2]/90 backdrop-blur-lg border-b border-slate-200/80 px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <img
              src="/icon-192.png"
              alt="Project X"
              className="w-8 h-8 rounded-xl shadow-xs"
            />
            <span className="font-display font-bold text-base text-slate-700 tracking-tight">
              Project X
            </span>
          </div>

          <div className="flex items-center gap-2">
            {(isSyncing || isHydrating) && (
              <div className="px-2.5 py-1 rounded-full bg-slate-100 flex items-center">
                <WormLoader compact />
              </div>
            )}
            {!isOnline && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-slate-100 text-slate-700 text-[11px] font-medium">
                <WifiOff className="w-3 h-3" /> Offline
              </span>
            )}
            {isOnline && pendingSyncCount > 0 && (
              <button
                type="button"
                onClick={syncNow}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-slate-100 text-slate-700 text-[11px] font-semibold"
              >
                <RefreshCw className={`w-3 h-3 ${isSyncing ? 'animate-spin' : ''}`} />
                Sync ({pendingSyncCount})
              </button>
            )}
          </div>
        </header>

        {/* Toast Banner */}
        {toast && (
          <div
            className={`fixed top-16 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-full text-xs font-semibold shadow-lg max-w-[90vw] truncate ${
              toast.type === 'error'
                ? 'bg-rose-500 text-[#FBFBF9]'
                : 'bg-[#5B7083] text-[#FBFBF9]'
            }`}
          >
            {toast.message}
          </div>
        )}

        {/* Main Content */}
        <main key={activeTab} className="flex-1 px-4 pt-4 pb-32 overflow-y-auto animate-fade-up">
          {children}
        </main>

        {/* Floating Quick-Add Button */}
        <button
          type="button"
          onClick={() => onOpenAddTx('expense')}
          aria-label="Add Transaction"
          className="fixed bottom-24 right-4 sm:right-[calc(50%-13rem+1.25rem)] z-30 w-13 h-13 rounded-full bg-[#5B7083] hover:bg-[#4A5D6E] text-[#FBFBF9] shadow-lg shadow-slate-500/30 flex items-center justify-center transition-transform duration-200 hover:scale-110 active:scale-95"
        >
          <Plus className="w-6 h-6" />
        </button>

        {/* Bubble Pop + Dock Magnify 5-Tab Floating Navbar */}
        <div className="fixed bottom-3 left-0 right-0 z-30 flex justify-center px-3 pointer-events-none pb-safe">
          <nav
            onMouseLeave={() => setHoveredIdx(null)}
            className="pointer-events-auto w-full max-w-[26rem] bg-[#FBFBF9]/95 backdrop-blur-xl border border-slate-200/80 shadow-xl shadow-slate-500/10 rounded-full px-1.5 py-1.5 flex items-center justify-around"
          >
            {NAV_ITEMS.map((item, idx) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              const dist = hoveredIdx === null ? 99 : Math.abs(hoveredIdx - idx);
              const magnifyClass =
                dist === 0
                  ? 'scale-120 -translate-y-1'
                  : dist === 1
                    ? 'scale-105 -translate-y-0.5'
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
                        ? 'bg-[#5B7083] text-[#FBFBF9] shadow-md shadow-slate-500/30 animate-bubble-pop'
                        : 'text-slate-500 hover:text-slate-700 hover:bg-[#EAECE9]'
                    }`}
                  >
                    <Icon className={`w-4.5 h-4.5 ${active ? 'stroke-[2.3]' : 'stroke-[1.9]'}`} />
                  </div>
                  <span
                    className={`text-[10px] mt-0.5 ${
                      active ? 'font-bold text-slate-700' : 'font-medium text-slate-500'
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
