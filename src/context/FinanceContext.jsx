import React, { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { buildDemoData } from '../data/demoData';
import { addDaysISO, formatCurrency, toISODate } from '../utils/format';
import {
  calculateBalances,
  calculateCategoryBudgets,
  calculateSmartBudget,
  DEFAULT_EXPENSE_CATEGORIES,
} from '../utils/finance';

const FinanceContext = createContext(null);

const DEMO_STORAGE_KEY = 'pennywise_demo_state_v1';
const LOCAL_USER_KEY = 'pennywise_local_user_v1';

const EMPTY_USER_STATE = {
  profile: {
    id: 'local-user',
    name: '',
    currency: 'INR',
    monthly_income: 0,
    opening_balance: 0,
    monthly_budget: 0,
    budget_start_day: 1,
    emergency_fund_target: 100000,
    custom_categories: [],
    notification_prefs: {
      dailyBudget: true,
      monthlyLimit: true,
      subscriptions: true,
      upcomingBills: true,
      goalMilestones: true,
    },
    onboarding_completed: false,
  },
  transactions: [],
  budget_categories: [],
  savings_goals: [],
  savings_contributions: [],
  subscriptions: [],
  upcoming_expenses: [],
  wishlist_items: [],
  no_spend_days: [],
};

function genId(prefix = 'id') {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export function FinanceProvider({ children }) {
  const [user, setUser] = useState(null);
  const [isDemoMode, setIsDemoMode] = useState(false);
  const [authLoading, setAuthLoading] = useState(true);
  const [isOnline, setIsOnline] = useState(typeof navigator !== 'undefined' ? navigator.onLine : true);
  const [syncQueue, setSyncQueue] = useState([]);
  const [isSyncing, setIsSyncing] = useState(false);
  const [toast, setToast] = useState(null);

  const [state, setState] = useState(EMPTY_USER_STATE);
  const lastTxFingerprintRef = useRef({ key: '', time: 0 });

  const showToast = (message, type = 'success') => {
    setToast({ id: Date.now(), message, type });
  };

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3200);
    return () => clearTimeout(t);
  }, [toast]);

  // Monitor online/offline status
  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  // Initialize Auth Session
  useEffect(() => {
    let mounted = true;

    async function init() {
      if (isSupabaseConfigured && supabase) {
        const { data } = await supabase.auth.getSession();
        if (mounted && data?.session?.user) {
          setUser(data.session.user);
          await loadUserState(data.session.user.id);
        } else if (mounted) {
          // Check if user was in demo mode previously
          const savedDemo = localStorage.getItem(DEMO_STORAGE_KEY);
          if (savedDemo) {
            try {
              setState(JSON.parse(savedDemo));
              setIsDemoMode(true);
            } catch {
              // ignore
            }
          }
        }
      } else {
        // Local-only mode (no Supabase env configured)
        const localUserRaw = localStorage.getItem(LOCAL_USER_KEY);
        if (localUserRaw && mounted) {
          try {
            const localUser = JSON.parse(localUserRaw);
            setUser(localUser);
            const saved = localStorage.getItem(`pennywise_data_${localUser.id}`);
            if (saved) setState(JSON.parse(saved));
          } catch {
            // ignore
          }
        } else if (mounted) {
          const savedDemo = localStorage.getItem(DEMO_STORAGE_KEY);
          if (savedDemo) {
            try {
              setState(JSON.parse(savedDemo));
              setIsDemoMode(true);
            } catch {
              // ignore
            }
          }
        }
      }
      if (mounted) setAuthLoading(false);
    }

    init();

    if (isSupabaseConfigured && supabase) {
      const { data: sub } = supabase.auth.onAuthStateChange(async (_event, session) => {
        if (!mounted) return;
        if (session?.user) {
          setUser(session.user);
          setIsDemoMode(false);
          await loadUserState(session.user.id);
        } else {
          setUser(null);
        }
      });
      return () => {
        mounted = false;
        sub.subscription.unsubscribe();
      };
    }
    return () => {
      mounted = false;
    };
  }, []);

  // Persist state to localStorage whenever it changes
  useEffect(() => {
    if (authLoading) return;
    if (isDemoMode) {
      localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(state));
    } else if (user?.id) {
      localStorage.setItem(`pennywise_data_${user.id}`, JSON.stringify(state));
    }
  }, [state, isDemoMode, user, authLoading]);

  async function loadUserState(uid) {
    const cacheKey = `pennywise_data_${uid}`;
    const cachedRaw = localStorage.getItem(cacheKey);
    if (cachedRaw) {
      try {
        setState(JSON.parse(cachedRaw));
      } catch {
        // ignore
      }
    }

    if (!isSupabaseConfigured || !supabase || !navigator.onLine) return;

    try {
      const [
        profRes,
        txRes,
        bcRes,
        goalsRes,
        contribRes,
        subsRes,
        upRes,
        wishRes,
        nsRes,
      ] = await Promise.all([
        supabase.from('profiles').select('*').eq('id', uid).maybeSingle(),
        supabase.from('transactions').select('*').eq('user_id', uid).order('date', { ascending: false }),
        supabase.from('budget_categories').select('*').eq('user_id', uid),
        supabase.from('savings_goals').select('*').eq('user_id', uid),
        supabase.from('savings_contributions').select('*').eq('user_id', uid).order('date', { ascending: false }),
        supabase.from('subscriptions').select('*').eq('user_id', uid),
        supabase.from('upcoming_expenses').select('*').eq('user_id', uid),
        supabase.from('wishlist_items').select('*').eq('user_id', uid),
        supabase.from('no_spend_days').select('*').eq('user_id', uid),
      ]);

      setState((prev) => ({
        profile: profRes.data || { ...EMPTY_USER_STATE.profile, id: uid },
        transactions: txRes.data || prev.transactions,
        budget_categories: bcRes.data || prev.budget_categories,
        savings_goals: goalsRes.data || prev.savings_goals,
        savings_contributions: contribRes.data || prev.savings_contributions,
        subscriptions: subsRes.data || prev.subscriptions,
        upcoming_expenses: upRes.data || prev.upcoming_expenses,
        wishlist_items: wishRes.data || prev.wishlist_items,
        no_spend_days: nsRes.data || prev.no_spend_days,
      }));
    } catch (err) {
      console.warn('Supabase load fallback to local cache:', err);
    }
  }

  // Queue or execute Supabase sync
  async function syncMutation(table, action, payload, matchId = null) {
    if (isDemoMode || !user?.id || !isSupabaseConfigured || !supabase) return;
    const item = { id: genId('sync'), table, action, payload, matchId, userId: user.id };

    if (!isOnline) {
      setSyncQueue((q) => {
        const next = [...q, item];
        localStorage.setItem(`pennywise_queue_${user.id}`, JSON.stringify(next));
        return next;
      });
      return;
    }

    try {
      await executeSyncItem(item);
    } catch {
      setSyncQueue((q) => {
        const next = [...q, item];
        localStorage.setItem(`pennywise_queue_${user.id}`, JSON.stringify(next));
        return next;
      });
    }
  }

  async function executeSyncItem(item) {
    const { table, action, payload, matchId, userId } = item;
    if (action === 'upsert') {
      const { error } = await supabase.from(table).upsert(payload);
      if (error) throw error;
    } else if (action === 'insert') {
      const { error } = await supabase.from(table).insert({ ...payload, user_id: userId });
      if (error) throw error;
    } else if (action === 'update') {
      const { error } = await supabase.from(table).update(payload).eq('id', matchId);
      if (error) throw error;
    } else if (action === 'delete') {
      const { error } = await supabase.from(table).delete().eq('id', matchId);
      if (error) throw error;
    }
  }

  async function syncNow() {
    if (!isOnline || syncQueue.length === 0 || !isSupabaseConfigured || !supabase) return;
    setIsSyncing(true);
    const remaining = [];
    for (const item of syncQueue) {
      try {
        await executeSyncItem(item);
      } catch {
        remaining.push(item);
      }
    }
    setSyncQueue(remaining);
    if (user?.id) {
      localStorage.setItem(`pennywise_queue_${user.id}`, JSON.stringify(remaining));
    }
    setIsSyncing(false);
    if (remaining.length === 0) showToast('All offline changes synced');
  }

  useEffect(() => {
    if (isOnline && syncQueue.length > 0) {
      syncNow();
    }
  }, [isOnline]);

  // Auth Actions
  async function signUp({ email, password, name }) {
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: { data: { name } },
      });
      if (error) throw error;
      if (data?.user) {
        setUser(data.user);
        setIsDemoMode(false);
        setState({
          ...EMPTY_USER_STATE,
          profile: { ...EMPTY_USER_STATE.profile, id: data.user.id, name: name || '' },
        });
      }
      return data;
    }

    // Local personal account fallback when Supabase keys are not set
    const localUser = { id: `local-${email.toLowerCase()}`, email, name };
    localStorage.setItem(LOCAL_USER_KEY, JSON.stringify(localUser));
    setUser(localUser);
    setIsDemoMode(false);
    const existing = localStorage.getItem(`pennywise_data_${localUser.id}`);
    if (existing) {
      setState(JSON.parse(existing));
    } else {
      setState({
        ...EMPTY_USER_STATE,
        profile: { ...EMPTY_USER_STATE.profile, id: localUser.id, name: name || '' },
      });
    }
    return { user: localUser };
  }

  async function signIn({ email, password }) {
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) throw error;
      setUser(data.user);
      setIsDemoMode(false);
      await loadUserState(data.user.id);
      return data;
    }

    const localUser = { id: `local-${email.toLowerCase()}`, email, name: email.split('@')[0] };
    localStorage.setItem(LOCAL_USER_KEY, JSON.stringify(localUser));
    setUser(localUser);
    setIsDemoMode(false);
    const existing = localStorage.getItem(`pennywise_data_${localUser.id}`);
    if (existing) {
      setState(JSON.parse(existing));
    } else {
      setState({
        ...EMPTY_USER_STATE,
        profile: { ...EMPTY_USER_STATE.profile, id: localUser.id, name: localUser.name },
      });
    }
    return { user: localUser };
  }

  async function resetPassword(email) {
    if (isSupabaseConfigured && supabase) {
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: window.location.origin,
      });
      if (error) throw error;
    }
    showToast('Password reset instructions sent if the account exists.');
  }

  async function signOut() {
    if (isSupabaseConfigured && supabase && !isDemoMode) {
      await supabase.auth.signOut();
    }
    localStorage.removeItem(LOCAL_USER_KEY);
    localStorage.removeItem(DEMO_STORAGE_KEY);
    setUser(null);
    setIsDemoMode(false);
    setState(EMPTY_USER_STATE);
  }

  function enterDemoMode() {
    const demo = buildDemoData();
    setState(demo);
    setIsDemoMode(true);
    setUser(null);
    localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(demo));
  }

  function resetDemoData() {
    const demo = buildDemoData();
    setState(demo);
    localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(demo));
    showToast('Demo data reset to defaults');
  }

  // Profile & Onboarding
  async function updateProfile(updates) {
    const updatedProfile = { ...state.profile, ...updates };
    setState((prev) => ({ ...prev, profile: updatedProfile }));
    await syncMutation('profiles', 'upsert', updatedProfile);
    showToast('Profile settings saved');
  }

  async function completeOnboarding(onboardingData) {
    const updatedProfile = {
      ...state.profile,
      ...onboardingData,
      onboarding_completed: true,
    };
    setState((prev) => ({ ...prev, profile: updatedProfile }));
    await syncMutation('profiles', 'upsert', updatedProfile);
    showToast('Welcome to Project X!');
  }

  // Custom Categories
  async function addCustomCategory(categoryName) {
    const trimmed = categoryName.trim();
    if (!trimmed) return;
    const existing = state.profile.custom_categories || [];
    if (existing.includes(trimmed) || DEFAULT_EXPENSE_CATEGORIES.includes(trimmed)) return;
    const nextCats = [...existing, trimmed];
    await updateProfile({ custom_categories: nextCats });
  }

  // Transactions (with duplicate submission guard)
  async function addTransaction(txInput) {
    const amount = Number(txInput.amount);
    if (!amount || amount <= 0) throw new Error('Amount must be greater than 0');

    const fingerprint = `${txInput.type}|${amount}|${txInput.category}|${txInput.description.trim()}|${txInput.date}`;
    const now = Date.now();
    if (
      lastTxFingerprintRef.current.key === fingerprint &&
      now - lastTxFingerprintRef.current.time < 5000
    ) {
      throw new Error('Duplicate transaction prevented. Please wait a moment.');
    }
    lastTxFingerprintRef.current = { key: fingerprint, time: now };

    const newTx = {
      id: genId('tx'),
      amount,
      type: txInput.type,
      category: txInput.category,
      description: txInput.description.trim(),
      date: txInput.date || toISODate(new Date()),
      notes: txInput.notes?.trim() || '',
      goal_id: txInput.goal_id || null,
      created_at: new Date().toISOString(),
    };

    setState((prev) => ({
      ...prev,
      transactions: [newTx, ...prev.transactions].sort((a, b) => b.date.localeCompare(a.date)),
    }));
    await syncMutation('transactions', 'insert', newTx);
    showToast('Transaction added');
    return newTx;
  }

  async function updateTransaction(id, updates) {
    const updated = { ...updates, amount: Number(updates.amount) };
    setState((prev) => ({
      ...prev,
      transactions: prev.transactions
        .map((tx) => (tx.id === id ? { ...tx, ...updated } : tx))
        .sort((a, b) => b.date.localeCompare(a.date)),
    }));
    await syncMutation('transactions', 'update', updated, id);
    showToast('Transaction updated');
  }

  async function deleteTransaction(id) {
    setState((prev) => ({
      ...prev,
      transactions: prev.transactions.filter((tx) => tx.id !== id),
    }));
    await syncMutation('transactions', 'delete', null, id);
    showToast('Transaction deleted');
  }

  // Category Budgets
  async function upsertBudgetCategory(category, monthlyLimit) {
    const limit = Math.max(0, Number(monthlyLimit) || 0);
    const existing = state.budget_categories.find((b) => b.category === category);
    if (existing) {
      const updated = { ...existing, monthly_limit: limit };
      setState((prev) => ({
        ...prev,
        budget_categories: prev.budget_categories.map((b) => (b.id === existing.id ? updated : b)),
      }));
      await syncMutation('budget_categories', 'update', { monthly_limit: limit }, existing.id);
    } else {
      const created = { id: genId('bc'), category, monthly_limit: limit };
      setState((prev) => ({
        ...prev,
        budget_categories: [...prev.budget_categories, created],
      }));
      await syncMutation('budget_categories', 'insert', created);
    }
    showToast(`Budget updated for ${category}`);
  }

  async function deleteBudgetCategory(id) {
    setState((prev) => ({
      ...prev,
      budget_categories: prev.budget_categories.filter((b) => b.id !== id),
    }));
    await syncMutation('budget_categories', 'delete', null, id);
    showToast('Category budget removed');
  }

  // Savings Goals & Contributions
  async function addSavingsGoal(goalInput) {
    const newGoal = {
      id: genId('goal'),
      name: goalInput.name.trim(),
      target_amount: Number(goalInput.target_amount),
      current_amount: Number(goalInput.current_amount) || 0,
      target_date: goalInput.target_date || null,
      description: goalInput.description?.trim() || '',
      icon: goalInput.icon || 'Target',
      is_emergency_fund: Boolean(goalInput.is_emergency_fund),
    };
    setState((prev) => ({
      ...prev,
      savings_goals: [...prev.savings_goals, newGoal],
    }));
    await syncMutation('savings_goals', 'insert', newGoal);
    showToast('Savings goal created');
    return newGoal;
  }

  async function updateSavingsGoal(id, updates) {
    setState((prev) => ({
      ...prev,
      savings_goals: prev.savings_goals.map((g) => (g.id === id ? { ...g, ...updates } : g)),
    }));
    await syncMutation('savings_goals', 'update', updates, id);
    showToast('Savings goal updated');
  }

  async function deleteSavingsGoal(id) {
    setState((prev) => ({
      ...prev,
      savings_goals: prev.savings_goals.filter((g) => g.id !== id),
    }));
    await syncMutation('savings_goals', 'delete', null, id);
    showToast('Savings goal deleted');
  }

  /**
   * Allocate or withdraw money from a savings goal.
   * Recorded as savings_transfer / savings_withdrawal (never counted as an expense or income).
   */
  async function contributeToGoal(goalId, rawAmount, type = 'deposit', note = '') {
    const amount = Number(rawAmount);
    if (!amount || amount <= 0) throw new Error('Enter a valid amount');
    const goal = state.savings_goals.find((g) => g.id === goalId);
    if (!goal) throw new Error('Goal not found');

    if (type === 'withdrawal' && amount > Number(goal.current_amount)) {
      throw new Error('Withdrawal exceeds current saved amount in this goal');
    }

    const nextAmount =
      type === 'deposit'
        ? Number(goal.current_amount) + amount
        : Number(goal.current_amount) - amount;

    const today = toISODate(new Date());
    const contribution = {
      id: genId('sc'),
      goal_id: goalId,
      amount,
      type,
      date: today,
      note: note.trim(),
    };

    const transferTx = {
      id: genId('tx'),
      amount,
      type: type === 'deposit' ? 'savings_transfer' : 'savings_withdrawal',
      category: 'Savings',
      description:
        type === 'deposit' ? `Transfer to ${goal.name}` : `Withdrawal from ${goal.name}`,
      date: today,
      notes: note.trim() || 'Savings goal transfer',
      goal_id: goalId,
      created_at: new Date().toISOString(),
    };

    setState((prev) => ({
      ...prev,
      savings_goals: prev.savings_goals.map((g) =>
        g.id === goalId ? { ...g, current_amount: nextAmount } : g
      ),
      savings_contributions: [contribution, ...prev.savings_contributions],
      transactions: [transferTx, ...prev.transactions],
    }));

    await Promise.all([
      syncMutation('savings_goals', 'update', { current_amount: nextAmount }, goalId),
      syncMutation('savings_contributions', 'insert', contribution),
      syncMutation('transactions', 'insert', transferTx),
    ]);

    showToast(
      type === 'deposit'
        ? `Added ${formatCurrency(amount, state.profile.currency)} to ${goal.name}`
        : `Withdrew ${formatCurrency(amount, state.profile.currency)} from ${goal.name}`
    );
  }

  // Subscriptions
  async function addSubscription(subInput) {
    const item = {
      id: genId('sub'),
      name: subInput.name.trim(),
      amount: Number(subInput.amount),
      frequency: subInput.frequency || 'monthly',
      next_payment_date: subInput.next_payment_date,
      category: subInput.category || 'Bills',
      active: true,
    };
    setState((prev) => ({ ...prev, subscriptions: [...prev.subscriptions, item] }));
    await syncMutation('subscriptions', 'insert', item);
    showToast('Subscription added');
  }

  async function deleteSubscription(id) {
    setState((prev) => ({
      ...prev,
      subscriptions: prev.subscriptions.filter((s) => s.id !== id),
    }));
    await syncMutation('subscriptions', 'delete', null, id);
    showToast('Subscription removed');
  }

  // Upcoming Expenses
  async function addUpcomingExpense(input) {
    const item = {
      id: genId('up'),
      title: input.title.trim(),
      amount: Number(input.amount),
      due_date: input.due_date,
      category: input.category || 'Bills',
      is_paid: false,
    };
    setState((prev) => ({ ...prev, upcoming_expenses: [...prev.upcoming_expenses, item] }));
    await syncMutation('upcoming_expenses', 'insert', item);
    showToast('Upcoming expense added');
  }

  async function markUpcomingPaid(id) {
    const item = state.upcoming_expenses.find((u) => u.id === id);
    if (!item || item.is_paid) return;
    setState((prev) => ({
      ...prev,
      upcoming_expenses: prev.upcoming_expenses.map((u) =>
        u.id === id ? { ...u, is_paid: true } : u
      ),
    }));
    await syncMutation('upcoming_expenses', 'update', { is_paid: true }, id);
    await addTransaction({
      amount: item.amount,
      type: 'expense',
      category: item.category || 'Bills',
      description: item.title,
      date: toISODate(new Date()),
      notes: 'Paid from upcoming bills',
    });
  }

  async function deleteUpcomingExpense(id) {
    setState((prev) => ({
      ...prev,
      upcoming_expenses: prev.upcoming_expenses.filter((u) => u.id !== id),
    }));
    await syncMutation('upcoming_expenses', 'delete', null, id);
    showToast('Upcoming expense removed');
  }

  // Wishlist
  async function addWishlistItem(input) {
    const item = {
      id: genId('wish'),
      name: input.name.trim(),
      expected_price: Number(input.expected_price),
      priority: input.priority || 'medium',
      purchased: false,
    };
    setState((prev) => ({ ...prev, wishlist_items: [...prev.wishlist_items, item] }));
    await syncMutation('wishlist_items', 'insert', item);
    showToast('Added to wishlist');
  }

  async function toggleWishlistPurchased(id) {
    const item = state.wishlist_items.find((w) => w.id === id);
    if (!item) return;
    const nextVal = !item.purchased;
    setState((prev) => ({
      ...prev,
      wishlist_items: prev.wishlist_items.map((w) =>
        w.id === id ? { ...w, purchased: nextVal } : w
      ),
    }));
    await syncMutation('wishlist_items', 'update', { purchased: nextVal }, id);
  }

  async function deleteWishlistItem(id) {
    setState((prev) => ({
      ...prev,
      wishlist_items: prev.wishlist_items.filter((w) => w.id !== id),
    }));
    await syncMutation('wishlist_items', 'delete', null, id);
    showToast('Wishlist item removed');
  }

  // No-Spend Challenge
  async function toggleNoSpendDay(dateISO, note = '') {
    const existing = state.no_spend_days.find((d) => d.date === dateISO);
    if (existing) {
      setState((prev) => ({
        ...prev,
        no_spend_days: prev.no_spend_days.filter((d) => d.id !== existing.id),
      }));
      await syncMutation('no_spend_days', 'delete', null, existing.id);
      showToast('No-spend day removed');
    } else {
      const item = { id: genId('ns'), date: dateISO, note: note.trim() };
      setState((prev) => ({
        ...prev,
        no_spend_days: [...prev.no_spend_days, item],
      }));
      await syncMutation('no_spend_days', 'insert', item);
      showToast('No-spend day logged!');
    }
  }

  // Derived Calculations
  const balances = useMemo(
    () => calculateBalances(state.profile, state.transactions, state.savings_goals),
    [state.profile, state.transactions, state.savings_goals]
  );

  const smartBudget = useMemo(
    () => calculateSmartBudget(state.profile, state.transactions, new Date()),
    [state.profile, state.transactions]
  );

  const categoryBudgets = useMemo(
    () =>
      calculateCategoryBudgets(
        state.budget_categories,
        state.transactions,
        smartBudget.period.startISO,
        smartBudget.period.endISO
      ),
    [state.budget_categories, state.transactions, smartBudget.period.startISO, smartBudget.period.endISO]
  );

  const allExpenseCategories = useMemo(
    () => [...DEFAULT_EXPENSE_CATEGORIES, ...(state.profile.custom_categories || [])],
    [state.profile.custom_categories]
  );

  // Active Notifications
  const notifications = useMemo(() => {
    const list = [];
    const prefs = state.profile.notification_prefs || {};
    const currency = state.profile.currency || 'INR';
    const today = toISODate(new Date());
    const inThreeDays = addDaysISO(today, 3);

    if (prefs.dailyBudget && smartBudget.monthlyBudget > 0) {
      list.push({
        id: 'notif-daily',
        title: 'Daily Budget Update',
        body:
          smartBudget.todayRemaining >= 0
            ? `You have ${formatCurrency(smartBudget.todayRemaining, currency)} remaining for today.`
            : `Today's budget exceeded by ${formatCurrency(Math.abs(smartBudget.todayRemaining), currency)}.`,
        type: smartBudget.todayRemaining >= 0 ? 'info' : 'warning',
      });
    }

    if (prefs.monthlyLimit && smartBudget.monthlyUtilizationPct >= 80) {
      list.push({
        id: 'notif-monthly',
        title: 'Monthly Budget Alert',
        body: `You've used ${Math.round(smartBudget.monthlyUtilizationPct)}% of your monthly budget.`,
        type: 'warning',
      });
    }

    if (prefs.subscriptions) {
      for (const sub of state.subscriptions) {
        if (sub.active && sub.next_payment_date >= today && sub.next_payment_date <= inThreeDays) {
          list.push({
            id: `notif-sub-${sub.id}`,
            title: `Upcoming Subscription: ${sub.name}`,
            body: `${formatCurrency(sub.amount, currency)} due soon (${sub.next_payment_date}).`,
            type: 'info',
          });
        }
      }
    }

    if (prefs.upcomingBills) {
      for (const bill of state.upcoming_expenses) {
        if (!bill.is_paid && bill.due_date >= today && bill.due_date <= inThreeDays) {
          list.push({
            id: `notif-bill-${bill.id}`,
            title: `Bill Due Soon: ${bill.title}`,
            body: `${formatCurrency(bill.amount, currency)} due on ${bill.due_date}.`,
            type: 'warning',
          });
        }
      }
    }

    if (prefs.goalMilestones) {
      for (const goal of state.savings_goals) {
        const pct = goal.target_amount > 0 ? (goal.current_amount / goal.target_amount) * 100 : 0;
        if (pct >= 100) {
          list.push({
            id: `notif-goal-${goal.id}`,
            title: `Goal Reached: ${goal.name}!`,
            body: `You've saved 100% of your ${formatCurrency(goal.target_amount, currency)} target.`,
            type: 'success',
          });
        }
      }
    }

    return list;
  }, [state, smartBudget]);

  const value = {
    user,
    isDemoMode,
    authLoading,
    isOnline,
    isSyncing,
    pendingSyncCount: syncQueue.length,
    toast,
    showToast,
    state,
    balances,
    smartBudget,
    categoryBudgets,
    allExpenseCategories,
    notifications,
    signUp,
    signIn,
    signOut,
    resetPassword,
    enterDemoMode,
    resetDemoData,
    syncNow,
    updateProfile,
    completeOnboarding,
    addCustomCategory,
    addTransaction,
    updateTransaction,
    deleteTransaction,
    upsertBudgetCategory,
    deleteBudgetCategory,
    addSavingsGoal,
    updateSavingsGoal,
    deleteSavingsGoal,
    contributeToGoal,
    addSubscription,
    deleteSubscription,
    addUpcomingExpense,
    markUpcomingPaid,
    deleteUpcomingExpense,
    addWishlistItem,
    toggleWishlistPurchased,
    deleteWishlistItem,
    toggleNoSpendDay,
  };

  return <FinanceContext.Provider value={value}>{children}</FinanceContext.Provider>;
}

export function useFinance() {
  const ctx = useContext(FinanceContext);
  if (!ctx) throw new Error('useFinance must be used inside FinanceProvider');
  return ctx;
}
