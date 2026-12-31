import React, { useState } from 'react';
import { FinanceProvider, useFinance } from './context/FinanceContext';
import AuthScreen from './components/AuthScreen';
import OnboardingModal from './components/OnboardingModal';
import Layout from './components/Layout';
import HomeDashboard from './components/HomeDashboard';
import TransactionsScreen from './components/TransactionsScreen';
import BudgetsScreen from './components/BudgetsScreen';
import GoalsScreen from './components/GoalsScreen';
import AnalyticsScreen from './components/AnalyticsScreen';
import ProfileScreen from './components/ProfileScreen';
import TransactionModal from './components/TransactionModal';

function AppShell() {
  const { user, authLoading, isHydrating, state } = useFinance();
  const [activeTab, setActiveTab] = useState('home');
  const [txModal, setTxModal] = useState({ open: false, type: 'expense', editTx: null });

  if (authLoading) {
    return (
      <div className="min-h-screen bg-[#FAFBF9] flex flex-col items-center justify-center gap-4 px-6">
        <img
          src="/icon-192.png"
          alt="Project X"
          className="w-14 h-14 rounded-2xl shadow-lg shadow-emerald-950/15 animate-fade-up"
        />
        <div className="w-36 h-1.5 bg-zinc-200 rounded-full overflow-hidden">
          <div className="h-full w-full bg-[#11382B] rounded-full animate-indeterminate" />
        </div>
        <p className="text-xs font-semibold text-zinc-500 tracking-wide">Loading Project X...</p>
      </div>
    );
  }

  if (!user) {
    return <AuthScreen />;
  }

  const needsOnboarding = !isHydrating && !state.profile.onboarding_completed;

  function openAddTx(type = 'expense') {
    setTxModal({ open: true, type, editTx: null });
  }

  function openEditTx(tx) {
    setTxModal({ open: true, type: tx.type, editTx: tx });
  }

  return (
    <>
      <Layout
        activeTab={activeTab === 'analytics' ? 'home' : activeTab}
        onTabChange={setActiveTab}
        onOpenAddTx={openAddTx}
      >
        {activeTab === 'home' && (
          <HomeDashboard onOpenAddTx={openAddTx} onNavigate={setActiveTab} />
        )}
        {activeTab === 'transactions' && <TransactionsScreen onEditTx={openEditTx} />}
        {activeTab === 'budgets' && <BudgetsScreen />}
        {activeTab === 'goals' && <GoalsScreen />}
        {activeTab === 'analytics' && (
          <AnalyticsScreen onBack={() => setActiveTab('home')} />
        )}
        {activeTab === 'profile' && <ProfileScreen onNavigate={setActiveTab} />}
      </Layout>

      <TransactionModal
        isOpen={txModal.open}
        onClose={() => setTxModal({ open: false, type: 'expense', editTx: null })}
        initialType={txModal.type}
        editTx={txModal.editTx}
      />

      {needsOnboarding && <OnboardingModal />}
    </>
  );
}

export default function App() {
  return (
    <FinanceProvider>
      <AppShell />
    </FinanceProvider>
  );
}
