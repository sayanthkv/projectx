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
  const { user, isDemoMode, authLoading, state } = useFinance();
  const [activeTab, setActiveTab] = useState('home');
  const [txModal, setTxModal] = useState({ open: false, type: 'expense', editTx: null });

  if (authLoading) {
    return (
      <div className="min-h-screen bg-[#FAFBF9] flex flex-col items-center justify-center gap-3">
        <img src="/icon.svg" alt="Project X" className="w-12 h-12 rounded-2xl animate-pulse shadow-md" />
        <p className="text-xs font-semibold text-zinc-500">Loading Project X...</p>
      </div>
    );
  }

  if (!user && !isDemoMode) {
    return <AuthScreen />;
  }

  const needsOnboarding = !isDemoMode && !state.profile.onboarding_completed;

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
