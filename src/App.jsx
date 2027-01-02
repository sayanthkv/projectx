import React, { useState } from 'react';
import { FinanceProvider, useFinance } from './context/FinanceContext';
import AuthScreen from './components/AuthScreen';
import OnboardingModal from './components/OnboardingModal';
import Layout from './components/Layout';
import HomeDashboard from './components/HomeDashboard';
import TransactionsScreen from './components/TransactionsScreen';
import SavingsScreen from './components/SavingsScreen';
import GoalsScreen from './components/GoalsScreen';
import ProfileScreen from './components/ProfileScreen';
import TransactionModal from './components/TransactionModal';
import WormLoader from './components/WormLoader';

function AppShell() {
  const { user, authLoading, isHydrating, state } = useFinance();
  const [activeTab, setActiveTab] = useState('home');
  const [txModal, setTxModal] = useState({ open: false, type: 'expense', editTx: null });

  if (authLoading) {
    return (
      <div className="min-h-screen bg-[#F4FBFA] flex flex-col items-center justify-center gap-5 px-6">
        <img
          src="/icon-192.png"
          alt="Project X"
          className="w-14 h-14 rounded-2xl shadow-lg shadow-[#1F4D5A]/15 animate-fade-up"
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
        activeTab={activeTab}
        onTabChange={setActiveTab}
        onOpenAddTx={openAddTx}
      >
        {activeTab === 'home' && (
          <HomeDashboard onOpenAddTx={openAddTx} onNavigate={setActiveTab} />
        )}
        {activeTab === 'transactions' && <TransactionsScreen onEditTx={openEditTx} />}
        {activeTab === 'savings' && (
          <SavingsScreen onNavigate={setActiveTab} onOpenAddTx={openAddTx} />
        )}
        {activeTab === 'goals' && <GoalsScreen />}
        {activeTab === 'profile' && <ProfileScreen />}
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
