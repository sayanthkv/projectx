import React, { useMemo, useState } from 'react';
import {
  Plus,
  ShieldCheck,
  Sparkles,
  CalendarCheck,
  Repeat,
  Receipt,
  Trash2,
  ArrowUpCircle,
  ArrowDownCircle,
  Check,
  Flame,
  Pencil,
  RotateCw,
} from 'lucide-react';
import { useFinance } from '../context/FinanceContext';
import { formatCurrency, formatDateDDMMYYYY, toISODate } from '../utils/format';
import { getGoalMetrics } from '../utils/finance';
import { getGoalIcon, GOAL_ICON_MAP } from '../utils/icons';

const SUB_TABS = [
  { id: 'goals', label: 'Goals' },
  { id: 'emergency', label: 'Emergency' },
  { id: 'wishlist', label: 'Wishlist' },
  { id: 'nospend', label: 'No-Spend' },
  { id: 'bills', label: 'Bills & Subs' },
];

export default function GoalsScreen() {
  const {
    state,
    balances,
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
    updateProfile,
  } = useFinance();

  const currency = state.profile.currency || 'INR';
  const [subTab, setSubTab] = useState('goals');

  // Goal Create/Edit State
  const [showGoalForm, setShowGoalForm] = useState(false);
  const [editingGoalId, setEditingGoalId] = useState(null);
  const [goalForm, setGoalForm] = useState({
    name: '',
    target_amount: '',
    target_date: '',
    description: '',
    icon: 'Target',
  });

  // Goal Transfer & Cancel Modal State
  const [transferModal, setTransferModal] = useState(null); // { goal, type: 'deposit'|'withdrawal' }
  const [cancelGoalModal, setCancelGoalModal] = useState(null); // goal object
  const [flippedGoals, setFlippedGoals] = useState({});
  const [transferAmount, setTransferAmount] = useState('');
  const [transferNote, setTransferNote] = useState('');
  const [transferErr, setTransferErr] = useState('');

  // Wishlist State
  const [wishForm, setWishForm] = useState({ name: '', expected_price: '', priority: 'medium' });

  // Subscriptions & Bills State
  const [subForm, setSubForm] = useState({
    name: '',
    amount: '',
    frequency: 'monthly',
    next_payment_date: toISODate(new Date()),
  });
  const [billForm, setBillForm] = useState({
    title: '',
    amount: '',
    due_date: toISODate(new Date()),
  });

  // Emergency Fund
  const emergencyGoal = useMemo(
    () => state.savings_goals.find((g) => g.is_emergency_fund),
    [state.savings_goals]
  );

  // No-Spend Streak Calculation
  const noSpendStats = useMemo(() => {
    const datesSet = new Set(state.no_spend_days.map((d) => d.date));
    const today = toISODate(new Date());
    let streak = 0;
    let cursor = new Date();
    // Check if today or yesterday starts streak
    if (!datesSet.has(toISODate(cursor))) {
      cursor.setDate(cursor.getDate() - 1);
    }
    while (datesSet.has(toISODate(cursor))) {
      streak += 1;
      cursor.setDate(cursor.getDate() - 1);
    }

    // Current month calendar days
    const now = new Date();
    const year = now.getFullYear();
    const month = now.getMonth();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const calendarDays = [];
    for (let day = 1; day <= daysInMonth; day++) {
      const iso = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      calendarDays.push({ day, iso, marked: datesSet.has(iso), isToday: iso === today });
    }

    return {
      total: state.no_spend_days.length,
      streak,
      todayMarked: datesSet.has(today),
      todayISO: today,
      calendarDays,
      monthName: now.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' }),
    };
  }, [state.no_spend_days]);

  async function handleSaveGoal(e) {
    e.preventDefault();
    if (!goalForm.name.trim() || Number(goalForm.target_amount) <= 0) return;
    if (editingGoalId) {
      await updateSavingsGoal(editingGoalId, {
        name: goalForm.name.trim(),
        target_amount: Number(goalForm.target_amount),
        target_date: goalForm.target_date || null,
        description: goalForm.description.trim(),
        icon: goalForm.icon,
      });
    } else {
      await addSavingsGoal(goalForm);
    }
    setGoalForm({ name: '', target_amount: '', target_date: '', description: '', icon: 'Target' });
    setEditingGoalId(null);
    setShowGoalForm(false);
  }

  async function handleTransferSubmit(e) {
    e.preventDefault();
    setTransferErr('');
    try {
      await contributeToGoal(
        transferModal.goal.id,
        Number(transferAmount),
        transferModal.type,
        transferNote
      );
      setTransferModal(null);
      setTransferAmount('');
      setTransferNote('');
    } catch (err) {
      setTransferErr(err.message);
    }
  }

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-bold text-orange-900">Savings & Wealth</h1>
        <p className="text-xs text-slate-500">
          Goals, emergency reserve, wishlist, no-spend & bills.
        </p>
      </div>

      {/* Sub-navigation pills */}
      <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-1">
        {SUB_TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setSubTab(t.id)}
            className={`px-3.5 py-1.5 rounded-full text-xs font-semibold shrink-0 transition ${
              subTab === t.id
                ? 'bg-orange-600 text-white'
                : 'bg-[#FFFDFB] border border-orange-100 text-slate-600'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* TAB 1: SAVINGS GOALS */}
      {subTab === 'goals' && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">
              Total Saved: {formatCurrency(balances.totalSaved, currency)}
            </span>
            <button
              type="button"
              onClick={() => {
                setEditingGoalId(null);
                setGoalForm({
                  name: '',
                  target_amount: '',
                  target_date: '',
                  description: '',
                  icon: 'Target',
                });
                setShowGoalForm((v) => !v);
              }}
              className="px-3 py-1.5 rounded-xl bg-orange-600 text-white text-xs font-semibold flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" /> New Goal
            </button>
          </div>

          {showGoalForm && (
            <form
              onSubmit={handleSaveGoal}
              className="bg-[#FFFDFB] rounded-3xl p-4 border border-orange-200 shadow-xs space-y-3"
            >
              <h3 className="text-xs font-bold text-orange-900">
                {editingGoalId ? 'Edit Savings Goal' : 'Create Savings Goal'}
              </h3>
              <input
                type="text"
                required
                value={goalForm.name}
                onChange={(e) => setGoalForm({ ...goalForm, name: e.target.value })}
                placeholder="Goal name (e.g. New Laptop, Travel)"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFF7F2] border border-orange-100 text-xs"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="number"
                  min={1}
                  required
                  value={goalForm.target_amount}
                  onChange={(e) => setGoalForm({ ...goalForm, target_amount: e.target.value })}
                  placeholder="Target amount"
                  className="px-3.5 py-2.5 rounded-xl bg-[#FFF7F2] border border-orange-100 text-xs font-bold tabular-nums"
                />
                <input
                  type="date"
                  value={goalForm.target_date}
                  onChange={(e) => setGoalForm({ ...goalForm, target_date: e.target.value })}
                  className="px-3 py-2.5 rounded-xl bg-[#FFF7F2] border border-orange-100 text-xs"
                />
              </div>
              <input
                type="text"
                value={goalForm.description}
                onChange={(e) => setGoalForm({ ...goalForm, description: e.target.value })}
                placeholder="Description (optional)"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFF7F2] border border-orange-100 text-xs"
              />
              <div className="flex flex-wrap gap-1.5">
                {Object.keys(GOAL_ICON_MAP).map((iconName) => {
                  const IconComp = GOAL_ICON_MAP[iconName];
                  return (
                    <button
                      key={iconName}
                      type="button"
                      onClick={() => setGoalForm({ ...goalForm, icon: iconName })}
                      className={`p-2 rounded-xl border ${
                        goalForm.icon === iconName
                          ? 'bg-orange-600 text-white border-orange-600'
                          : 'bg-[#FFF7F2] text-slate-600 border-orange-100'
                      }`}
                    >
                      <IconComp className="w-4 h-4" />
                    </button>
                  );
                })}
              </div>
              <div className="flex gap-2">
                <button
                  type="submit"
                  className="flex-1 py-2.5 rounded-xl bg-orange-600 text-white text-xs font-semibold"
                >
                  {editingGoalId ? 'Update Goal' : 'Create Goal'}
                </button>
                <button
                  type="button"
                  onClick={() => setShowGoalForm(false)}
                  className="px-4 py-2.5 rounded-xl bg-orange-50/80 text-slate-600 text-xs font-semibold"
                >
                  Cancel
                </button>
              </div>
            </form>
          )}

          {state.savings_goals.length === 0 ? (
            <div className="bg-[#FFFDFB] rounded-3xl p-8 text-center border border-orange-100/70">
              <p className="text-sm font-semibold text-slate-600">No savings goals yet</p>
              <p className="text-xs text-slate-400 mt-1">
                Create a goal to start allocating money without counting it as an expense.
              </p>
            </div>
          ) : (
            state.savings_goals.map((goal) => {
              const Icon = getGoalIcon(goal.icon);
              const metrics = getGoalMetrics(goal, state.savings_contributions);
              const isFlipped = Boolean(flippedGoals[goal.id]);

              return (
                <div key={goal.id} className="perspective-1000">
                  <div
                    className={`relative transition-transform duration-500 preserve-3d ${
                      isFlipped ? 'rotate-y-180' : ''
                    }`}
                  >
                    {/* Front Face */}
                    <div className="backface-hidden bg-[#FFFDFB] rounded-3xl p-4 border border-slate-200/80 shadow-xs space-y-3">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-2xl bg-orange-50 text-orange-700 flex items-center justify-center shrink-0">
                            <Icon className="w-5 h-5" />
                          </div>
                          <div>
                            <div className="flex items-center gap-1.5">
                              <h3 className="text-sm font-bold text-orange-900">{goal.name}</h3>
                              {goal.is_emergency_fund && (
                                <span className="px-2 py-0.5 rounded-full bg-orange-100 text-orange-800 text-[10px] font-bold">
                                  Emergency
                                </span>
                              )}
                            </div>
                            {goal.description && (
                              <p className="text-[11px] text-slate-500">{goal.description}</p>
                            )}
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() =>
                            setFlippedGoals((prev) => ({ ...prev, [goal.id]: true }))
                          }
                          className="px-2.5 py-1 rounded-full bg-slate-50 border border-slate-200 text-slate-600 text-[11px] font-semibold flex items-center gap-1 hover:bg-slate-100"
                          aria-label="Open goal 3D menu"
                        >
                          <RotateCw className="w-3 h-3" /> Menu
                        </button>
                      </div>

                      <div>
                        <div className="flex items-baseline justify-between text-xs mb-1.5">
                          <span className="font-bold tabular-nums text-orange-900">
                            {formatCurrency(goal.current_amount, currency)}{' '}
                            <span className="font-normal text-slate-400">
                              / {formatCurrency(goal.target_amount, currency)}
                            </span>
                          </span>
                          <span className="font-bold text-orange-700 tabular-nums">
                            {Math.round(metrics.pct)}%
                          </span>
                        </div>
                        <div className="h-2.5 w-full bg-slate-100 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-orange-600 rounded-full transition-all duration-500"
                            style={{ width: `${metrics.pct}%` }}
                          />
                        </div>
                        <div className="flex items-center justify-between text-[11px] text-slate-500 mt-1.5">
                          <span>Remaining: {formatCurrency(metrics.remaining, currency)}</span>
                          <span>
                            {metrics.estimatedDateISO
                              ? `Est: ${formatDateDDMMYYYY(metrics.estimatedDateISO)}`
                              : metrics.statusLabel}
                          </span>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => {
                            setTransferErr('');
                            setTransferModal({ goal, type: 'deposit' });
                          }}
                          className="py-2 rounded-xl bg-orange-50 hover:bg-orange-100 text-orange-800 text-xs font-semibold flex items-center justify-center gap-1.5"
                        >
                          <ArrowUpCircle className="w-4 h-4" /> Add Money
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setTransferErr('');
                            setTransferModal({ goal, type: 'withdrawal' });
                          }}
                          disabled={Number(goal.current_amount) <= 0}
                          className="py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold flex items-center justify-center gap-1.5 disabled:opacity-40"
                        >
                          <ArrowDownCircle className="w-4 h-4" /> Withdraw
                        </button>
                      </div>
                    </div>

                    {/* Back Face (3D Flip Action Menu) */}
                    <div className="backface-hidden rotate-y-180 absolute inset-0 bg-[#FFFDFB] rounded-3xl p-4 border border-orange-200 shadow-sm flex flex-col justify-between">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-orange-700 truncate">
                          {goal.name} — Actions
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            setFlippedGoals((prev) => ({ ...prev, [goal.id]: false }))
                          }
                          className="px-2.5 py-1 rounded-full bg-orange-50 text-orange-700 text-[11px] font-semibold flex items-center gap-1"
                        >
                          <RotateCw className="w-3 h-3" /> Back
                        </button>
                      </div>

                      <div className="grid grid-cols-2 gap-2 my-auto">
                        <button
                          type="button"
                          onClick={() => {
                            setFlippedGoals((prev) => ({ ...prev, [goal.id]: false }));
                            setTransferErr('');
                            setTransferModal({ goal, type: 'deposit' });
                          }}
                          className="py-2.5 rounded-xl bg-orange-50 text-orange-800 text-xs font-semibold flex items-center justify-center gap-1"
                        >
                          <ArrowUpCircle className="w-3.5 h-3.5" /> Add Money
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setFlippedGoals((prev) => ({ ...prev, [goal.id]: false }));
                            setTransferErr('');
                            setTransferModal({ goal, type: 'withdrawal' });
                          }}
                          disabled={Number(goal.current_amount) <= 0}
                          className="py-2.5 rounded-xl bg-slate-100 text-slate-700 text-xs font-semibold flex items-center justify-center gap-1 disabled:opacity-40"
                        >
                          <ArrowDownCircle className="w-3.5 h-3.5" /> Withdraw
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setFlippedGoals((prev) => ({ ...prev, [goal.id]: false }));
                            setEditingGoalId(goal.id);
                            setGoalForm({
                              name: goal.name,
                              target_amount: String(goal.target_amount),
                              target_date: goal.target_date || '',
                              description: goal.description || '',
                              icon: goal.icon || 'Target',
                            });
                            setShowGoalForm(true);
                          }}
                          className="py-2.5 rounded-xl bg-slate-100 text-slate-800 text-xs font-semibold flex items-center justify-center gap-1"
                        >
                          <Pencil className="w-3.5 h-3.5" /> Edit Goal
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setFlippedGoals((prev) => ({ ...prev, [goal.id]: false }));
                            setCancelGoalModal(goal);
                          }}
                          className="py-2.5 rounded-xl bg-rose-50 text-rose-700 text-xs font-semibold flex items-center justify-center gap-1"
                        >
                          <Trash2 className="w-3.5 h-3.5" /> Cancel Goal
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* TAB 2: EMERGENCY FUND */}
      {subTab === 'emergency' && (
        <div className="bg-[#FFFDFB] rounded-3xl p-5 border border-orange-100/70 shadow-xs space-y-4">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-orange-600 text-orange-100 flex items-center justify-center">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-base font-bold text-orange-900">Emergency Fund</h2>
              <p className="text-xs text-slate-500">Recommended: 6 months of essential expenses</p>
            </div>
          </div>

          {emergencyGoal ? (
            <>
              <div className="p-4 rounded-2xl bg-[#FFF8F5]">
                <p className="text-xs text-slate-500">Current Emergency Reserve</p>
                <p className="text-2xl font-extrabold tabular-nums text-orange-900 mt-0.5">
                  {formatCurrency(emergencyGoal.current_amount, currency)}
                </p>
                <p className="text-xs text-slate-500 mt-1">
                  Target: {formatCurrency(emergencyGoal.target_amount, currency)}
                </p>
                <div className="h-2.5 w-full bg-zinc-200 rounded-full overflow-hidden mt-3">
                  <div
                    className="h-full bg-amber-600 rounded-full"
                    style={{
                      width: `${Math.min(
                        100,
                        (emergencyGoal.current_amount / emergencyGoal.target_amount) * 100
                      )}%`,
                    }}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setTransferModal({ goal: emergencyGoal, type: 'deposit' })}
                  className="py-2.5 rounded-xl bg-orange-600 text-white text-xs font-semibold"
                >
                  + Add to Reserve
                </button>
                <button
                  type="button"
                  onClick={() => setTransferModal({ goal: emergencyGoal, type: 'withdrawal' })}
                  className="py-2.5 rounded-xl bg-orange-50/80 text-slate-600 text-xs font-semibold"
                >
                  Withdraw
                </button>
              </div>
            </>
          ) : (
            <div className="text-center py-4 space-y-3">
              <p className="text-xs text-slate-500">
                You don't have an Emergency Fund goal yet.
              </p>
              <button
                type="button"
                onClick={async () => {
                  const target =
                    Number(state.profile.emergency_fund_target) ||
                    Math.max(50000, (Number(state.profile.monthly_budget) || 15000) * 6);
                  await addSavingsGoal({
                    name: 'Emergency Fund',
                    target_amount: target,
                    current_amount: 0,
                    description: '6 months essential reserve',
                    icon: 'ShieldCheck',
                    is_emergency_fund: true,
                  });
                  await updateProfile({ emergency_fund_target: target });
                }}
                className="px-4 py-2.5 rounded-xl bg-orange-600 text-white text-xs font-semibold"
              >
                Create Emergency Fund Goal
              </button>
            </div>
          )}
        </div>
      )}

      {/* TAB 3: WISHLIST */}
      {subTab === 'wishlist' && (
        <div className="space-y-3">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!wishForm.name.trim() || Number(wishForm.expected_price) <= 0) return;
              await addWishlistItem(wishForm);
              setWishForm({ name: '', expected_price: '', priority: 'medium' });
            }}
            className="bg-[#FFFDFB] rounded-3xl p-4 border border-orange-100/70 shadow-xs space-y-2.5"
          >
            <h3 className="text-xs font-bold text-orange-900 flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-amber-600" /> Add Wishlist Item
            </h3>
            <input
              type="text"
              required
              value={wishForm.name}
              onChange={(e) => setWishForm({ ...wishForm, name: e.target.value })}
              placeholder="Item name (e.g. Sony Headphones)"
              className="w-full px-3.5 py-2 rounded-xl bg-[#FFF7F2] border border-orange-100 text-xs"
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                type="number"
                min={1}
                required
                value={wishForm.expected_price}
                onChange={(e) => setWishForm({ ...wishForm, expected_price: e.target.value })}
                placeholder="Expected price"
                className="px-3.5 py-2 rounded-xl bg-[#FFF7F2] border border-orange-100 text-xs font-bold tabular-nums"
              />
              <select
                value={wishForm.priority}
                onChange={(e) => setWishForm({ ...wishForm, priority: e.target.value })}
                className="px-3 py-2 rounded-xl bg-[#FFF7F2] border border-orange-100 text-xs"
              >
                <option value="high">High Priority</option>
                <option value="medium">Medium Priority</option>
                <option value="low">Low Priority</option>
              </select>
            </div>
            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-orange-600 text-white text-xs font-semibold"
            >
              Add to Wishlist
            </button>
          </form>

          {state.wishlist_items.map((item) => {
            const needMore = Math.max(0, Number(item.expected_price) - balances.availableBalance);
            return (
              <div
                key={item.id}
                className="bg-[#FFFDFB] rounded-2xl p-3.5 border border-orange-100/70 flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <button
                    type="button"
                    onClick={() => toggleWishlistPurchased(item.id)}
                    className={`w-6 h-6 rounded-full border flex items-center justify-center shrink-0 ${
                      item.purchased
                        ? 'bg-amber-600 border-amber-600 text-white'
                        : 'border-zinc-300'
                    }`}
                  >
                    {item.purchased && <Check className="w-3.5 h-3.5" />}
                  </button>
                  <div className="min-w-0">
                    <p
                      className={`text-xs font-bold truncate ${
                        item.purchased ? 'line-through text-slate-400' : 'text-orange-900'
                      }`}
                    >
                      {item.name}
                    </p>
                    <p className="text-[11px] text-slate-500">
                      {formatCurrency(item.expected_price, currency)} •{' '}
                      <span className="capitalize">{item.priority}</span>
                    </p>
                    {!item.purchased && (
                      <p className="text-[10px] text-orange-700 font-medium mt-0.5">
                        {needMore === 0
                          ? 'Affordable with current balance!'
                          : `Need ${formatCurrency(needMore, currency)} more`}
                      </p>
                    )}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => deleteWishlistItem(item.id)}
                  className="text-slate-400 hover:text-rose-600"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            );
          })}
        </div>
      )}

      {/* TAB 4: NO-SPEND CHALLENGE */}
      {subTab === 'nospend' && (
        <div className="space-y-3">
          <div className="bg-[#FFFDFB] rounded-3xl p-4.5 border border-orange-100/70 shadow-xs">
            <div className="flex items-center justify-between mb-3">
              <div>
                <h2 className="text-sm font-bold text-orange-900">No-Spend Challenge</h2>
                <p className="text-[11px] text-slate-500">Avoided unnecessary spending today?</p>
              </div>
              <button
                type="button"
                onClick={() => toggleNoSpendDay(noSpendStats.todayISO)}
                className={`px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition ${
                  noSpendStats.todayMarked
                    ? 'bg-amber-600 text-white'
                    : 'bg-orange-600 text-white'
                }`}
              >
                <CalendarCheck className="w-4 h-4" />
                {noSpendStats.todayMarked ? 'Today Marked' : 'Mark Today'}
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2 mb-4">
              <div className="p-3 rounded-2xl bg-orange-50 border border-amber-100 flex items-center gap-2.5">
                <Flame className="w-5 h-5 text-amber-600" />
                <div>
                  <p className="text-[10px] text-orange-800 font-medium">Current Streak</p>
                  <p className="text-base font-extrabold text-orange-900">
                    {noSpendStats.streak} days
                  </p>
                </div>
              </div>
              <div className="p-3 rounded-2xl bg-[#FFF8F5] border border-orange-100/70">
                <p className="text-[10px] text-slate-500 font-medium">Total No-Spend Days</p>
                <p className="text-base font-extrabold text-orange-900">{noSpendStats.total} days</p>
              </div>
            </div>

            <p className="text-xs font-bold text-slate-600 mb-2">{noSpendStats.monthName}</p>
            <div className="grid grid-cols-7 gap-1.5">
              {noSpendStats.calendarDays.map((d) => (
                <button
                  key={d.iso}
                  type="button"
                  onClick={() => toggleNoSpendDay(d.iso)}
                  className={`h-9 rounded-xl text-xs font-semibold transition ${
                    d.marked
                      ? 'bg-amber-600 text-white shadow-2xs'
                      : d.isToday
                        ? 'bg-orange-50 border border-amber-500 text-amber-900'
                        : 'bg-[#FFF7F2] text-slate-600 hover:bg-orange-50/80'
                  }`}
                >
                  {d.day}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 5: SUBSCRIPTIONS & UPCOMING BILLS */}
      {subTab === 'bills' && (
        <div className="space-y-4">
          {/* Subscriptions */}
          <div className="bg-[#FFFDFB] rounded-3xl p-4 border border-orange-100/70 shadow-xs space-y-3">
            <h3 className="text-sm font-bold text-orange-900 flex items-center gap-1.5">
              <Repeat className="w-4 h-4 text-amber-600" /> Subscriptions
            </h3>

            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!subForm.name.trim() || Number(subForm.amount) <= 0) return;
                await addSubscription(subForm);
                setSubForm({
                  name: '',
                  amount: '',
                  frequency: 'monthly',
                  next_payment_date: toISODate(new Date()),
                });
              }}
              className="grid grid-cols-2 gap-2 p-3 rounded-2xl bg-[#FFF7F2]"
            >
              <input
                type="text"
                required
                value={subForm.name}
                onChange={(e) => setSubForm({ ...subForm, name: e.target.value })}
                placeholder="Name (e.g. Netflix)"
                className="col-span-2 px-3 py-2 rounded-xl bg-[#FFFDFB] border border-orange-100 text-xs"
              />
              <input
                type="number"
                min={1}
                required
                value={subForm.amount}
                onChange={(e) => setSubForm({ ...subForm, amount: e.target.value })}
                placeholder="Amount"
                className="px-3 py-2 rounded-xl bg-[#FFFDFB] border border-orange-100 text-xs tabular-nums"
              />
              <select
                value={subForm.frequency}
                onChange={(e) => setSubForm({ ...subForm, frequency: e.target.value })}
                className="px-3 py-2 rounded-xl bg-[#FFFDFB] border border-orange-100 text-xs"
              >
                <option value="monthly">Monthly</option>
                <option value="weekly">Weekly</option>
                <option value="quarterly">Quarterly</option>
                <option value="yearly">Yearly</option>
              </select>
              <input
                type="date"
                required
                value={subForm.next_payment_date}
                onChange={(e) => setSubForm({ ...subForm, next_payment_date: e.target.value })}
                className="px-3 py-2 rounded-xl bg-[#FFFDFB] border border-orange-100 text-xs"
              />
              <button
                type="submit"
                className="py-2 rounded-xl bg-orange-600 text-white text-xs font-semibold"
              >
                Add Sub
              </button>
            </form>

            <div className="divide-y divide-orange-100/70">
              {state.subscriptions.map((sub) => (
                <div key={sub.id} className="py-2.5 flex items-center justify-between">
                  <div>
                    <p className="text-xs font-bold text-orange-900">{sub.name}</p>
                    <p className="text-[11px] text-slate-500 capitalize">
                      {sub.frequency} • Next: {formatDateDDMMYYYY(sub.next_payment_date)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold tabular-nums text-orange-900">
                      {formatCurrency(sub.amount, currency)}
                    </span>
                    <button
                      type="button"
                      onClick={() => deleteSubscription(sub.id)}
                      className="text-slate-400 hover:text-rose-600"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Upcoming Expenses */}
          <div className="bg-[#FFFDFB] rounded-3xl p-4 border border-orange-100/70 shadow-xs space-y-3">
            <h3 className="text-sm font-bold text-orange-900 flex items-center gap-1.5">
              <Receipt className="w-4 h-4 text-amber-600" /> Upcoming Bills
            </h3>

            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!billForm.title.trim() || Number(billForm.amount) <= 0) return;
                await addUpcomingExpense(billForm);
                setBillForm({ title: '', amount: '', due_date: toISODate(new Date()) });
              }}
              className="grid grid-cols-2 gap-2 p-3 rounded-2xl bg-[#FFF7F2]"
            >
              <input
                type="text"
                required
                value={billForm.title}
                onChange={(e) => setBillForm({ ...billForm, title: e.target.value })}
                placeholder="Bill title (e.g. Rent)"
                className="col-span-2 px-3 py-2 rounded-xl bg-[#FFFDFB] border border-orange-100 text-xs"
              />
              <input
                type="number"
                min={1}
                required
                value={billForm.amount}
                onChange={(e) => setBillForm({ ...billForm, amount: e.target.value })}
                placeholder="Amount"
                className="px-3 py-2 rounded-xl bg-[#FFFDFB] border border-orange-100 text-xs tabular-nums"
              />
              <input
                type="date"
                required
                value={billForm.due_date}
                onChange={(e) => setBillForm({ ...billForm, due_date: e.target.value })}
                className="px-3 py-2 rounded-xl bg-[#FFFDFB] border border-orange-100 text-xs"
              />
              <button
                type="submit"
                className="col-span-2 py-2 rounded-xl bg-orange-600 text-white text-xs font-semibold"
              >
                Add Upcoming Bill
              </button>
            </form>

            <div className="divide-y divide-orange-100/70">
              {state.upcoming_expenses.map((bill) => (
                <div key={bill.id} className="py-2.5 flex items-center justify-between gap-2">
                  <div>
                    <p
                      className={`text-xs font-bold ${
                        bill.is_paid ? 'line-through text-slate-400' : 'text-orange-900'
                      }`}
                    >
                      {bill.title}
                    </p>
                    <p className="text-[11px] text-slate-500">
                      Due: {formatDateDDMMYYYY(bill.due_date)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold tabular-nums text-orange-900">
                      {formatCurrency(bill.amount, currency)}
                    </span>
                    {!bill.is_paid && (
                      <button
                        type="button"
                        onClick={() => markUpcomingPaid(bill.id)}
                        className="px-2.5 py-1 rounded-lg bg-orange-50 text-orange-800 text-[11px] font-semibold"
                      >
                        Mark Paid
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => deleteUpcomingExpense(bill.id)}
                      className="text-slate-400 hover:text-rose-600"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Cancel Goal Modal */}
      {cancelGoalModal && (
        <div className="fixed inset-0 z-50 bg-orange-900/20 backdrop-blur-xs flex items-end sm:items-center justify-center">
          <div className="bg-[#FFFDFB] w-full max-w-md rounded-t-3xl sm:rounded-3xl p-5 space-y-4 shadow-2xl">
            <h3 className="text-base font-bold text-orange-900">
              Cancel Goal: {cancelGoalModal.name}
            </h3>
            {Number(cancelGoalModal.current_amount) > 0 ? (
              <>
                <p className="text-xs text-slate-600 leading-relaxed">
                  You have{' '}
                  <span className="font-bold text-orange-900">
                    {formatCurrency(cancelGoalModal.current_amount, currency)}
                  </span>{' '}
                  saved in this goal. Do you want to add this balance back to your main account?
                </p>
                <div className="space-y-2">
                  <button
                    type="button"
                    onClick={async () => {
                      await deleteSavingsGoal(cancelGoalModal.id, true);
                      setCancelGoalModal(null);
                    }}
                    className="w-full py-3 rounded-xl bg-orange-600 text-white text-xs font-semibold"
                  >
                    Yes, Return {formatCurrency(cancelGoalModal.current_amount, currency)} to Account
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      await deleteSavingsGoal(cancelGoalModal.id, false);
                      setCancelGoalModal(null);
                    }}
                    className="w-full py-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold"
                  >
                    No, Delete Without Returning Balance
                  </button>
                  <button
                    type="button"
                    onClick={() => setCancelGoalModal(null)}
                    className="w-full py-2.5 rounded-xl bg-orange-50/80 text-slate-600 text-xs font-semibold"
                  >
                    Keep Goal
                  </button>
                </div>
              </>
            ) : (
              <>
                <p className="text-xs text-slate-600">
                  Are you sure you want to cancel and delete this goal?
                </p>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={async () => {
                      await deleteSavingsGoal(cancelGoalModal.id, false);
                      setCancelGoalModal(null);
                    }}
                    className="flex-1 py-3 rounded-xl bg-rose-600 text-white text-xs font-semibold"
                  >
                    Delete Goal
                  </button>
                  <button
                    type="button"
                    onClick={() => setCancelGoalModal(null)}
                    className="px-4 py-3 rounded-xl bg-orange-50/80 text-slate-600 text-xs font-semibold"
                  >
                    Keep
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* Goal Deposit / Withdrawal Modal */}
      {transferModal && (
        <div className="fixed inset-0 z-50 bg-orange-900/20 backdrop-blur-xs flex items-end sm:items-center justify-center">
          <form
            onSubmit={handleTransferSubmit}
            className="bg-[#FFFDFB] w-full max-w-md rounded-t-3xl sm:rounded-3xl p-5 space-y-4 shadow-2xl"
          >
            <h3 className="text-base font-bold text-orange-900">
              {transferModal.type === 'deposit'
                ? `Add Money to ${transferModal.goal.name}`
                : `Withdraw from ${transferModal.goal.name}`}
            </h3>
            <p className="text-xs text-slate-500">
              {transferModal.type === 'deposit'
                ? 'Deducted from your Available Balance as a savings transfer (not counted as an expense).'
                : 'Returned to your Available Balance (not counted as income).'}
            </p>
            <input
              type="number"
              min={1}
              step="0.01"
              required
              autoFocus
              value={transferAmount}
              onChange={(e) => setTransferAmount(e.target.value)}
              placeholder="Amount"
              className="w-full px-4 py-3 rounded-2xl bg-[#FFF7F2] border border-orange-100 text-xl font-bold tabular-nums"
            />
            <input
              type="text"
              value={transferNote}
              onChange={(e) => setTransferNote(e.target.value)}
              placeholder="Note (optional)"
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFF7F2] border border-orange-100 text-xs"
            />
            {transferErr && (
              <p className="text-xs text-rose-600 font-medium">{transferErr}</p>
            )}
            <div className="flex gap-2">
              <button
                type="submit"
                className="flex-1 py-3 rounded-xl bg-orange-600 text-white text-xs font-semibold"
              >
                Confirm Transfer
              </button>
              <button
                type="button"
                onClick={() => setTransferModal(null)}
                className="px-4 py-3 rounded-xl bg-orange-50/80 text-slate-600 text-xs font-semibold"
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
