import React, { useEffect, useState } from 'react';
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
import PinLockScreen from './components/PinLockScreen';
import {
  getInitialTab,
  initBackNavigation,
  pushTabHistory,
} from './utils/backNavigation';

function AppShell() {
  const { user, authLoading, isHydrating, hasHydrated, isPinLocked, state } = useFinance();
  const [activeTab, setActiveTab] = useState(() => getInitialTab());
  const [txModal, setTxModal] = useState({ open: false, type: 'expense', editTx: null });

  useEffect(() => {
    return initBackNavigation((restoredTab) => {
      setActiveTab(restoredTab);
    });
  }, []);

  function navigateToTab(nextTab) {
    if (nextTab === activeTab) return;
    pushTabHistory(nextTab);
    setActiveTab(nextTab);
  }

  const initialHydrationPending =
    Boolean(user) && !hasHydrated && isHydrating && state.transactions.length === 0 && !state.profile.onboarding_completed;

  if (authLoading || initialHydrationPending) {
    return (
      <div className="min-h-screen bg-[#F5F5F7] flex items-center justify-center">
        <WormLoader />
      </div>
    );
  }

  if (!user) {
    return <AuthScreen />;
  }

  if (isPinLocked) {
    return <PinLockScreen />;
  }

  const needsOnboarding = hasHydrated && !state.profile.onboarding_completed;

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
        onTabChange={navigateToTab}
        onOpenAddTx={openAddTx}
      >
        {activeTab === 'home' && (
          <HomeDashboard onOpenAddTx={openAddTx} onNavigate={navigateToTab} />
        )}
        {activeTab === 'transactions' && <TransactionsScreen onEditTx={openEditTx} />}
        {activeTab === 'savings' && (
          <SavingsScreen onNavigate={navigateToTab} onOpenAddTx={openAddTx} />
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
