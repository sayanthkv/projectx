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
import WormLoader from './components/WormLoader';

function AppShell() {
  const { user, authLoading, isHydrating, state } = useFinance();
  const [activeTab, setActiveTab] = useState('home');
  const [txModal, setTxModal] = useState({ open: false, type: 'expense', editTx: null });

  if (authLoading) {
    return (
      <div className="min-h-screen bg-[#FFF8F5] flex flex-col items-center justify-center gap-5 px-6">
        <img
          src="/icon-192.png"
          alt="Project X"
          className="w-14 h-14 rounded-2xl shadow-lg shadow-orange-900/15 animate-fade-up"
        />
        <WormLoader label="Loading Project X..." />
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
