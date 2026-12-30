import {
  Utensils,
  Car,
  ShoppingBag,
  Film,
  Receipt,
  GraduationCap,
  HeartPulse,
  Sparkles,
  Plane,
  CircleDollarSign,
  Briefcase,
  Laptop,
  TrendingUp,
  Gift,
  RotateCcw,
  PiggyBank,
  Target,
  ShieldCheck,
  Smartphone,
  Home,
} from 'lucide-react';

export const CATEGORY_ICON_MAP = {
  Food: Utensils,
  Transportation: Car,
  Shopping: ShoppingBag,
  Entertainment: Film,
  Bills: Receipt,
  Education: GraduationCap,
  Health: HeartPulse,
  'Personal Care': Sparkles,
  Travel: Plane,
  Other: CircleDollarSign,
  Salary: Briefcase,
  Freelance: Laptop,
  Business: TrendingUp,
  Investments: TrendingUp,
  Gift: Gift,
  Refund: RotateCcw,
  'Other Income': CircleDollarSign,
  Savings: PiggyBank,
};

export const GOAL_ICON_MAP = {
  Target,
  Laptop,
  Smartphone,
  ShieldCheck,
  Plane,
  GraduationCap,
  PiggyBank,
  Home,
  HeartPulse,
  Car,
};

export function getCategoryIcon(category) {
  return CATEGORY_ICON_MAP[category] || CircleDollarSign;
}

export function getGoalIcon(iconName) {
  return GOAL_ICON_MAP[iconName] || Target;
}
