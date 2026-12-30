import { addDaysISO, toISODate } from '../utils/format';

export function buildDemoData() {
  const today = toISODate(new Date());
  const d = (offset) => addDaysISO(today, offset);

  const profile = {
    id: 'demo-user',
    name: 'Aarav Sharma',
    currency: 'INR',
    monthly_income: 75000,
    opening_balance: 32500,
    monthly_budget: 24000,
    daily_budget: 800,
    budget_start_day: 14,
    cycle_start_date: null,
    cycle_end_date: null,
    emergency_fund_target: 150000,
    custom_categories: ['Coffee & Snacks', 'Subscriptions'],
    notification_prefs: {
      dailyBudget: true,
      monthlyLimit: true,
      subscriptions: true,
      upcomingBills: true,
      goalMilestones: true,
    },
    onboarding_completed: true,
  };

  const savings_goals = [
    {
      id: 'goal-1',
      name: 'MacBook Air M4',
      target_amount: 95000,
      current_amount: 64000,
      target_date: d(90),
      description: 'Upgrade for freelance & coding work',
      icon: 'Laptop',
      is_emergency_fund: false,
    },
    {
      id: 'goal-2',
      name: 'Emergency Fund',
      target_amount: 150000,
      current_amount: 92000,
      target_date: d(180),
      description: '6 months essential living expenses',
      icon: 'ShieldCheck',
      is_emergency_fund: true,
    },
    {
      id: 'goal-3',
      name: 'Ladakh Bike Trip',
      target_amount: 40000,
      current_amount: 18500,
      target_date: d(120),
      description: 'Summer road trip with friends',
      icon: 'Plane',
      is_emergency_fund: false,
    },
    {
      id: 'goal-4',
      name: 'Pixel / New Phone',
      target_amount: 55000,
      current_amount: 21000,
      target_date: d(150),
      description: 'Planned upgrade later this year',
      icon: 'Smartphone',
      is_emergency_fund: false,
    },
  ];

  const savings_contributions = [
    { id: 'sc-1', goal_id: 'goal-1', amount: 12000, type: 'deposit', date: d(-25), note: 'Monthly laptop allocation' },
    { id: 'sc-2', goal_id: 'goal-1', amount: 8000, type: 'deposit', date: d(-5), note: 'Freelance bonus transfer' },
    { id: 'sc-3', goal_id: 'goal-2', amount: 10000, type: 'deposit', date: d(-15), note: 'Emergency reserve' },
    { id: 'sc-4', goal_id: 'goal-3', amount: 4500, type: 'deposit', date: d(-8), note: 'Trip fund' },
  ];

  const transactions = [
    {
      id: 'tx-1',
      amount: 75000,
      type: 'income',
      category: 'Salary',
      description: 'Monthly Salary Credit',
      date: d(-24),
      notes: 'TechCorp India Pvt Ltd',
    },
    {
      id: 'tx-2',
      amount: 12500,
      type: 'income',
      category: 'Freelance',
      description: 'UI Design Sprint Payout',
      date: d(-6),
      notes: 'Client milestone 2',
    },
    {
      id: 'tx-3',
      amount: 220,
      type: 'expense',
      category: 'Food',
      description: 'Filter Coffee & Masala Dosa',
      date: today,
      notes: 'Morning breakfast',
    },
    {
      id: 'tx-4',
      amount: 145,
      type: 'expense',
      category: 'Transportation',
      description: 'Metro & Auto Commute',
      date: today,
      notes: 'Office round trip',
    },
    {
      id: 'tx-5',
      amount: 1850,
      type: 'expense',
      category: 'Food',
      description: 'Weekly Groceries (BigBasket)',
      date: d(-1),
      notes: 'Fruits, veggies, staples',
    },
    {
      id: 'tx-6',
      amount: 899,
      type: 'expense',
      category: 'Bills',
      description: 'Airtel Fiber Broadband',
      date: d(-2),
      notes: 'Monthly internet plan',
    },
    {
      id: 'tx-7',
      amount: 8000,
      type: 'savings_transfer',
      category: 'Savings',
      description: 'Transfer to MacBook Air M4',
      date: d(-5),
      notes: 'Goal contribution',
      goal_id: 'goal-1',
    },
    {
      id: 'tx-8',
      amount: 1290,
      type: 'expense',
      category: 'Entertainment',
      description: 'IMAX Movie & Popcorn',
      date: d(-4),
      notes: 'Weekend outing',
    },
    {
      id: 'tx-9',
      amount: 2450,
      type: 'expense',
      category: 'Shopping',
      description: 'Running Shoes (Decathlon)',
      date: d(-7),
      notes: 'Fitness gear',
    },
    {
      id: 'tx-10',
      amount: 640,
      type: 'expense',
      category: 'Health',
      description: 'Pharmacy & Vitamins',
      date: d(-9),
      notes: '',
    },
    {
      id: 'tx-11',
      amount: 4500,
      type: 'savings_transfer',
      category: 'Savings',
      description: 'Transfer to Ladakh Bike Trip',
      date: d(-8),
      notes: 'Goal contribution',
      goal_id: 'goal-3',
    },
    {
      id: 'tx-12',
      amount: 1650,
      type: 'expense',
      category: 'Transportation',
      description: 'Petrol Refill',
      date: d(-11),
      notes: 'Full tank',
    },
    {
      id: 'tx-13',
      amount: 3200,
      type: 'expense',
      category: 'Bills',
      description: 'BESCOM Electricity Bill',
      date: d(-14),
      notes: 'Monthly utility',
    },
    {
      id: 'tx-14',
      amount: 1500,
      type: 'expense',
      category: 'Education',
      description: 'System Design Course',
      date: d(-18),
      notes: 'Annual access',
    },
    {
      id: 'tx-15',
      amount: 980,
      type: 'expense',
      category: 'Food',
      description: 'Dinner with Friends',
      date: d(-20),
      notes: 'Split bill',
    },
  ];

  const budget_categories = [
    { id: 'bc-1', category: 'Food', monthly_limit: 5500 },
    { id: 'bc-2', category: 'Transportation', monthly_limit: 3000 },
    { id: 'bc-3', category: 'Shopping', monthly_limit: 3000 },
    { id: 'bc-4', category: 'Entertainment', monthly_limit: 2000 },
    { id: 'bc-5', category: 'Bills', monthly_limit: 5000 },
  ];

  const subscriptions = [
    { id: 'sub-1', name: 'Spotify Duo', amount: 149, frequency: 'monthly', next_payment_date: d(4), category: 'Entertainment', active: true },
    { id: 'sub-2', name: 'Airtel Fiber', amount: 899, frequency: 'monthly', next_payment_date: d(12), category: 'Bills', active: true },
    { id: 'sub-3', name: 'YouTube Premium', amount: 149, frequency: 'monthly', next_payment_date: d(9), category: 'Entertainment', active: true },
    { id: 'sub-4', name: 'iCloud+ 200GB', amount: 219, frequency: 'monthly', next_payment_date: d(18), category: 'Bills', active: true },
  ];

  const upcoming_expenses = [
    { id: 'up-1', title: 'House Rent', amount: 16000, due_date: d(3), category: 'Bills', is_paid: false },
    { id: 'up-2', title: 'Gym Membership Renewal', amount: 2500, due_date: d(7), category: 'Health', is_paid: false },
    { id: 'up-3', title: 'Car Insurance Installment', amount: 4200, due_date: d(16), category: 'Transportation', is_paid: false },
  ];

  const wishlist_items = [
    { id: 'wish-1', name: 'Sony WH-1000XM5 Headphones', expected_price: 26990, priority: 'medium', purchased: false },
    { id: 'wish-2', name: 'Mechanical Keyboard (Keychron)', expected_price: 8999, priority: 'high', purchased: false },
    { id: 'wish-3', name: 'Kindle Paperwhite', expected_price: 14999, priority: 'low', purchased: false },
  ];

  const no_spend_days = [
    { id: 'ns-1', date: d(-3), note: 'Cooked all meals at home' },
    { id: 'ns-2', date: d(-10), note: 'Zero impulse buys' },
    { id: 'ns-3', date: d(-12), note: 'Walked & home coffee' },
    { id: 'ns-4', date: d(-13), note: 'Weekend reading at home' },
  ];

  return {
    profile,
    transactions,
    budget_categories,
    savings_goals,
    savings_contributions,
    subscriptions,
    upcoming_expenses,
    wishlist_items,
    no_spend_days,
  };
}
