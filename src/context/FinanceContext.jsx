import React, { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { SINGLE_USER_AUTH } from '../config/auth';
import { hashPin, sanitizeAmount, sanitizeText } from '../utils/security';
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
const LOGIN_GUARD_KEY = 'projectx_login_guard_v1';
const PIN_HASH_KEY = 'projectx_pin_hash_v1';

const EMPTY_USER_STATE = {
  profile: {
    id: 'local-user',
    name: '',
    currency: 'INR',
    monthly_income: 0,
    opening_balance: 0,
    monthly_budget: 0,
    daily_budget: 0,
    budget_start_day: 14,
    cycle_start_date: null,
    cycle_end_date: null,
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
  lent_records: [],
};

function genId() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

export function FinanceProvider({ children }) {
  const [user, setUser] = useState(null);
  const [isDemoMode, setIsDemoMode] = useState(false);
  const [authLoading, setAuthLoading] = useState(true);
  const [isOnline, setIsOnline] = useState(typeof navigator !== 'undefined' ? navigator.onLine : true);
  const [syncQueue, setSyncQueue] = useState([]);
  const [isSyncing, setIsSyncing] = useState(false);
  const [isHydrating, setIsHydrating] = useState(false);
  const [hasHydrated, setHasHydrated] = useState(false);
  const hydratedUidRef = useRef(null);
  const [toast, setToast] = useState(null);
  const [hasPin, setHasPin] = useState(() => Boolean(localStorage.getItem(PIN_HASH_KEY)));
  const [isPinLocked, setIsPinLocked] = useState(() => Boolean(localStorage.getItem(PIN_HASH_KEY)));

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
          hydratedUidRef.current = data.session.user.id;
          await loadUserState(data.session.user.id);
        } else if (mounted) {
          setHasHydrated(true);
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
        if (mounted) setHasHydrated(true);
      }
      if (mounted) setAuthLoading(false);
    }

    init();

    if (isSupabaseConfigured && supabase) {
      const { data: sub } = supabase.auth.onAuthStateChange(async (event, session) => {
        if (!mounted) return;
        if (event === 'TOKEN_REFRESHED') return;
        if (session?.user) {
          const isSameUser = hydratedUidRef.current === session.user.id;
          setUser(session.user);
          setIsDemoMode(false);
          if (!isSameUser) {
            hydratedUidRef.current = session.user.id;
            setHasHydrated(false);
            await loadUserState(session.user.id, { silent: false });
          } else {
            await loadUserState(session.user.id, { silent: true });
          }
        } else {
          hydratedUidRef.current = null;
          setHasHydrated(true);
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

  async function loadUserState(uid, { silent = false } = {}) {
    const cacheKey = `pennywise_data_${uid}`;
    if (!silent) {
      const cachedRaw = localStorage.getItem(cacheKey);
      if (cachedRaw) {
        try {
          setState(JSON.parse(cachedRaw));
        } catch {
          // ignore
        }
      }
    }

    if (!isSupabaseConfigured || !supabase || !navigator.onLine) {
      setHasHydrated(true);
      return;
    }

    if (!silent) setIsHydrating(true);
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
        lentRes,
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
        supabase.from('lent_records').select('*').eq('user_id', uid).order('date', { ascending: false }),
      ]);

      if (profRes.error) {
        console.error('Supabase profile fetch error:', profRes.error);
        showToast(`Sync error: ${profRes.error.message}`, 'error');
      }

      setState((prev) => ({
        profile: profRes.data
          ? { ...EMPTY_USER_STATE.profile, ...profRes.data, id: uid }
          : { ...(prev.profile || EMPTY_USER_STATE.profile), id: uid },
        transactions: Array.isArray(txRes.data) ? txRes.data : prev.transactions,
        budget_categories: Array.isArray(bcRes.data) ? bcRes.data : prev.budget_categories,
        savings_goals: Array.isArray(goalsRes.data) ? goalsRes.data : prev.savings_goals,
        savings_contributions: Array.isArray(contribRes.data) ? contribRes.data : prev.savings_contributions,
        subscriptions: Array.isArray(subsRes.data) ? subsRes.data : prev.subscriptions,
        upcoming_expenses: Array.isArray(upRes.data) ? upRes.data : prev.upcoming_expenses,
        wishlist_items: Array.isArray(wishRes.data) ? wishRes.data : prev.wishlist_items,
        no_spend_days: Array.isArray(nsRes.data) ? nsRes.data : prev.no_spend_days,
        lent_records: Array.isArray(lentRes?.data) ? lentRes.data : (prev.lent_records || []),
      }));
    } catch (err) {
      console.warn('Supabase load fallback to local cache:', err);
    } finally {
      if (!silent) setIsHydrating(false);
      setHasHydrated(true);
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
    } catch (err) {
      console.error(`Supabase sync failed for ${table} (${action}):`, err);
      showToast(`Cloud sync pending: ${err.message || 'Check connection'}`, 'error');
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
    if (!isOnline || !isSupabaseConfigured || !supabase || !user?.id) return;
    setIsSyncing(true);
    try {
      if (syncQueue.length > 0) {
        const remaining = [];
        for (const item of syncQueue) {
          try {
            await executeSyncItem(item);
          } catch {
            remaining.push(item);
          }
        }
        setSyncQueue(remaining);
        localStorage.setItem(`pennywise_queue_${user.id}`, JSON.stringify(remaining));
        if (remaining.length === 0) showToast('All offline changes synced');
      }
      await loadUserState(user.id, { silent: true });
    } finally {
      setIsSyncing(false);
    }
  }

  useEffect(() => {
    if (isOnline && user?.id && !isDemoMode) {
      syncNow();
    }
  }, [isOnline]);

  // Auto-refresh from Supabase silently on focus/visibility, 20s poll, and Realtime changes
  useEffect(() => {
    if (!user?.id || isDemoMode || !isSupabaseConfigured || !supabase) return;
    const handleRefresh = () => {
      if (document.visibilityState === 'visible' && navigator.onLine) {
        loadUserState(user.id, { silent: true });
      }
    };
    window.addEventListener('focus', handleRefresh);
    document.addEventListener('visibilitychange', handleRefresh);

    const interval = setInterval(() => {
      if (document.visibilityState === 'visible' && navigator.onLine) {
        loadUserState(user.id, { silent: true });
      }
    }, 20000);

    const channel = supabase
      .channel(`sync-${user.id}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'transactions', filter: `user_id=eq.${user.id}` },
        () => loadUserState(user.id, { silent: true })
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'savings_goals', filter: `user_id=eq.${user.id}` },
        () => loadUserState(user.id, { silent: true })
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'profiles', filter: `id=eq.${user.id}` },
        () => loadUserState(user.id, { silent: true })
      )
      .subscribe();

    return () => {
      window.removeEventListener('focus', handleRefresh);
      document.removeEventListener('visibilitychange', handleRefresh);
      clearInterval(interval);
      supabase.removeChannel(channel);
    };
  }, [user?.id, isDemoMode]);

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
        hydratedUidRef.current = data.user.id;
        setHasHydrated(true);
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
    hydratedUidRef.current = localUser.id;
    setHasHydrated(true);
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
    const cleanEmail = email.trim().toLowerCase();

    // Check rate-limit lockout
    try {
      const rawGuard = localStorage.getItem(LOGIN_GUARD_KEY);
      if (rawGuard) {
        const guard = JSON.parse(rawGuard);
        if (guard.lockedUntil && Date.now() < guard.lockedUntil) {
          const secs = Math.ceil((guard.lockedUntil - Date.now()) / 1000);
          throw new Error(`Too many attempts. Wait ${secs}s before retrying.`);
        }
      }
    } catch (e) {
      if (e.message?.startsWith('Too many attempts')) throw e;
    }

    const recordFailure = () => {
      try {
        const raw = localStorage.getItem(LOGIN_GUARD_KEY);
        const prev = raw ? JSON.parse(raw) : { count: 0 };
        const count = (prev.count || 0) + 1;
        const lockedUntil = count >= 5 ? Date.now() + 60_000 : 0;
        localStorage.setItem(LOGIN_GUARD_KEY, JSON.stringify({ count: count >= 5 ? 0 : count, lockedUntil }));
      } catch {
        // ignore
      }
    };

    if (cleanEmail !== SINGLE_USER_AUTH.email.toLowerCase()) {
      recordFailure();
      throw new Error('Unauthorized email address.');
    }

    if (!isSupabaseConfigured || !supabase) {
      throw new Error('Cloud authentication is not configured.');
    }

    const { data, error } = await supabase.auth.signInWithPassword({
      email: cleanEmail,
      password,
    });

    if (error || !data?.user) {
      recordFailure();
      throw new Error('Invalid email or password.');
    }

    localStorage.removeItem(LOGIN_GUARD_KEY);
    hydratedUidRef.current = data.user.id;
    setHasHydrated(false);
    setUser(data.user);
    setIsDemoMode(false);
    await loadUserState(data.user.id);
    return data;
  }

  async function setAppPin(pin) {
    if (!/^\d{4}$/.test(pin)) throw new Error('PIN must be 4 digits');
    const hashed = await hashPin(pin);
    localStorage.setItem(PIN_HASH_KEY, hashed);
    setHasPin(true);
    setIsPinLocked(false);
    showToast('4-digit App Lock PIN enabled');
  }

  async function unlockWithPin(pin) {
    const stored = localStorage.getItem(PIN_HASH_KEY);
    if (!stored) {
      setIsPinLocked(false);
      return true;
    }
    const hashed = await hashPin(pin);
    if (hashed === stored) {
      setIsPinLocked(false);
      return true;
    }
    throw new Error('Incorrect PIN');
  }

  function removeAppPin() {
    localStorage.removeItem(PIN_HASH_KEY);
    setHasPin(false);
    setIsPinLocked(false);
    showToast('App Lock PIN removed');
  }

  function lockAppNow() {
    if (hasPin) setIsPinLocked(true);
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
    // Wipe all cached financial data on sign out to prevent local data leaks
    for (const key of Object.keys(localStorage)) {
      if (key.startsWith('pennywise_') || key.startsWith('sb-')) {
        localStorage.removeItem(key);
      }
    }
    hydratedUidRef.current = null;
    setHasHydrated(false);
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

  async function clearAllData() {
    const uid = user?.id || 'owner-user';
    const freshState = {
      ...EMPTY_USER_STATE,
      profile: {
        ...EMPTY_USER_STATE.profile,
        id: uid,
        name: state.profile.name || '',
      },
    };
    setState(freshState);

    if (isDemoMode) {
      localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(freshState));
      showToast('All data cleared. Starting fresh!');
      return;
    }

    localStorage.setItem(`pennywise_data_${uid}`, JSON.stringify(freshState));
    localStorage.removeItem(`pennywise_queue_${uid}`);
    setSyncQueue([]);

    if (isSupabaseConfigured && supabase && user?.id && isOnline) {
      try {
        await Promise.all([
          supabase.from('transactions').delete().eq('user_id', user.id),
          supabase.from('budget_categories').delete().eq('user_id', user.id),
          supabase.from('savings_contributions').delete().eq('user_id', user.id),
          supabase.from('savings_goals').delete().eq('user_id', user.id),
          supabase.from('subscriptions').delete().eq('user_id', user.id),
          supabase.from('upcoming_expenses').delete().eq('user_id', user.id),
          supabase.from('wishlist_items').delete().eq('user_id', user.id),
          supabase.from('no_spend_days').delete().eq('user_id', user.id),
          supabase.from('lent_records').delete().eq('user_id', user.id),
          supabase.from('budgets').delete().eq('user_id', user.id),
          supabase.from('profiles').upsert(freshState.profile),
        ]);
      } catch (err) {
        console.warn('Supabase clear partial error:', err);
      }
    }
    showToast('All data cleared. Starting fresh!');
  }

  // Profile & Onboarding
  async function updateProfile(updates) {
    const uid = user?.id || state.profile.id;
    const updatedProfile = { ...state.profile, ...updates, id: uid };
    setState((prev) => ({ ...prev, profile: updatedProfile }));
    await syncMutation('profiles', 'upsert', updatedProfile);
    showToast('Profile settings saved');
  }

  async function completeOnboarding(onboardingData) {
    const uid = user?.id || state.profile.id;
    const updatedProfile = {
      ...state.profile,
      ...onboardingData,
      id: uid,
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

  // Transactions (with duplicate submission guard & input sanitization; allows negative values)
  async function addTransaction(txInput) {
    const amount = sanitizeAmount(txInput.amount);
    if (Number.isNaN(amount) || amount === 0) throw new Error('Amount cannot be 0');

    const safeDesc = sanitizeText(txInput.description, 120) || sanitizeText(txInput.category, 50);
    const safeCat = sanitizeText(txInput.category, 50) || 'Other';
    const safeNotes = sanitizeText(txInput.notes, 240);

    const fingerprint = `${txInput.type}|${amount}|${safeCat}|${safeDesc}|${txInput.date}`;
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
      category: safeCat,
      description: safeDesc,
      date: txInput.date || toISODate(new Date()),
      notes: safeNotes,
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
    const targetTx = state.transactions.find((tx) => tx.id === id);
    setState((prev) => ({
      ...prev,
      transactions: prev.transactions.filter((tx) => tx.id !== id),
    }));
    await syncMutation('transactions', 'delete', null, id);

    // If deleting a linked goal transfer/withdrawal, reconcile the goal's saved amount
    if (targetTx?.goal_id && (targetTx.type === 'savings_transfer' || targetTx.type === 'savings_withdrawal')) {
      const goal = state.savings_goals.find((g) => g.id === targetTx.goal_id);
      if (goal) {
        const currentAmt = Number(goal.current_amount) || 0;
        const delta = Number(targetTx.amount) || 0;
        const reconciledAmt =
          targetTx.type === 'savings_transfer'
            ? Math.max(0, Math.round((currentAmt - delta + Number.EPSILON) * 100) / 100)
            : Math.round((currentAmt + delta + Number.EPSILON) * 100) / 100;

        setState((prev) => ({
          ...prev,
          savings_goals: prev.savings_goals.map((g) =>
            g.id === goal.id ? { ...g, current_amount: reconciledAmt } : g
          ),
        }));
        await syncMutation('savings_goals', 'update', { current_amount: reconciledAmt }, goal.id);
      }
    }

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
      name: sanitizeText(goalInput.name, 80),
      target_amount: Number(goalInput.target_amount),
      current_amount: Number(goalInput.current_amount) || 0,
      target_date: goalInput.target_date || null,
      description: sanitizeText(goalInput.description, 160),
      icon: goalInput.icon || 'Target',
      priority: goalInput.priority || 'medium',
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

  async function deleteSavingsGoal(id, returnToAccount = false) {
    const goal = state.savings_goals.find((g) => g.id === id);
    const savedAmt = Number(goal?.current_amount) || 0;

    if (returnToAccount && goal && savedAmt > 0) {
      const today = toISODate(new Date());
      const returnTx = {
        id: genId('tx'),
        amount: savedAmt,
        type: 'savings_withdrawal',
        category: 'Savings',
        description: `Returned from cancelled goal: ${goal.name}`,
        date: today,
        notes: 'Goal cancelled — balance returned to account',
        goal_id: null,
        created_at: new Date().toISOString(),
      };
      setState((prev) => ({
        ...prev,
        savings_goals: prev.savings_goals.filter((g) => g.id !== id),
        transactions: [returnTx, ...prev.transactions],
      }));
      await Promise.all([
        syncMutation('transactions', 'insert', returnTx),
        syncMutation('savings_goals', 'delete', null, id),
      ]);
      showToast(
        `Goal cancelled. ${formatCurrency(savedAmt, state.profile.currency)} returned to account.`
      );
      return;
    }

    setState((prev) => ({
      ...prev,
      savings_goals: prev.savings_goals.filter((g) => g.id !== id),
    }));
    await syncMutation('savings_goals', 'delete', null, id);
    showToast('Goal cancelled');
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

    const currentAmt = Number(goal.current_amount) || 0;
    const targetAmt = Number(goal.target_amount) || 0;
    const remainingToLimit = Math.max(
      0,
      Math.round((targetAmt - currentAmt + Number.EPSILON) * 100) / 100
    );

    if (type === 'deposit' && targetAmt > 0) {
      if (remainingToLimit <= 0) {
        throw new Error(`${goal.name} has already reached its target limit`);
      }
      if (amount - remainingToLimit > 0.001) {
        throw new Error(
          `Cannot exceed goal limit. You only need ${formatCurrency(remainingToLimit, state.profile.currency)} more`
        );
      }
    }

    if (type === 'withdrawal' && amount > currentAmt) {
      throw new Error('Withdrawal exceeds current saved amount in this goal');
    }

    const nextAmount =
      type === 'deposit'
        ? Math.round((currentAmt + amount + Number.EPSILON) * 100) / 100
        : Math.max(0, Math.round((currentAmt - amount + Number.EPSILON) * 100) / 100);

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

  // Lent / Owed Records ("Friend Owes Me")
  async function addLentRecord(input) {
    const amount = sanitizeAmount(input.amount);
    if (!amount || amount <= 0) throw new Error('Owed amount must be greater than 0');
    const item = {
      id: genId('lent'),
      person_name: sanitizeText(input.person_name, 60) || 'Friend',
      amount,
      description: sanitizeText(input.description, 120) || 'Split / Lent',
      date: input.date || toISODate(new Date()),
      is_settled: false,
    };
    setState((prev) => ({
      ...prev,
      lent_records: [item, ...(prev.lent_records || [])],
    }));
    await syncMutation('lent_records', 'insert', item);
    showToast(`Tracked: ${item.person_name} owes ${formatCurrency(amount, state.profile.currency)}`);
    return item;
  }

  async function settleLentRecord(id) {
    const item = (state.lent_records || []).find((r) => r.id === id);
    if (!item || item.is_settled) return;
    setState((prev) => ({
      ...prev,
      lent_records: (prev.lent_records || []).map((r) =>
        r.id === id ? { ...r, is_settled: true } : r
      ),
    }));
    await syncMutation('lent_records', 'update', { is_settled: true }, id);
    showToast(`${item.person_name} paid back ${formatCurrency(item.amount, state.profile.currency)}!`);
  }

  async function deleteLentRecord(id) {
    setState((prev) => ({
      ...prev,
      lent_records: (prev.lent_records || []).filter((r) => r.id !== id),
    }));
    await syncMutation('lent_records', 'delete', null, id);
    showToast('Record removed');
  }

  // Derived Calculations
  const balances = useMemo(
    () => calculateBalances(state.profile, state.transactions, state.savings_goals, state.lent_records || []),
    [state.profile, state.transactions, state.savings_goals, state.lent_records]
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
    isHydrating,
    hasHydrated,
    hasPin,
    isPinLocked,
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
    setAppPin,
    unlockWithPin,
    removeAppPin,
    lockAppNow,
    resetPassword,
    enterDemoMode,
    resetDemoData,
    clearAllData,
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
    addLentRecord,
    settleLentRecord,
    deleteLentRecord,
  };

  return <FinanceContext.Provider value={value}>{children}</FinanceContext.Provider>;
}

export function useFinance() {
  const ctx = useContext(FinanceContext);
  if (!ctx) throw new Error('useFinance must be used inside FinanceProvider');
  return ctx;
}
