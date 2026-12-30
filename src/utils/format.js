export const CURRENCY_CONFIG = {
  INR: { symbol: '₹', locale: 'en-IN', code: 'INR', name: 'Indian Rupee (₹)' },
  USD: { symbol: '$', locale: 'en-US', code: 'USD', name: 'US Dollar ($)' },
  EUR: { symbol: '€', locale: 'de-DE', code: 'EUR', name: 'Euro (€)' },
  GBP: { symbol: '£', locale: 'en-GB', code: 'GBP', name: 'British Pound (£)' },
};

/**
 * Format numeric amount with currency symbol (defaults to INR ₹ with en-IN grouping).
 */
export function formatCurrency(amount, currency = 'INR', options = {}) {
  const num = Number(amount) || 0;
  const cfg = CURRENCY_CONFIG[currency] || CURRENCY_CONFIG.INR;
  const absFormatted = new Intl.NumberFormat(cfg.locale, {
    style: 'currency',
    currency: cfg.code,
    minimumFractionDigits: options.decimals ?? (Math.abs(num % 1) > 0.001 ? 2 : 0),
    maximumFractionDigits: options.decimals ?? 2,
  }).format(Math.abs(num));

  if (num < 0) return `-${absFormatted}`;
  return absFormatted;
}

/**
 * Format YYYY-MM-DD or Date into DD/MM/YYYY.
 */
export function formatDateDDMMYYYY(input) {
  if (!input) return '';
  if (typeof input === 'string' && /^\d{4}-\d{2}-\d{2}/.test(input)) {
    const [y, m, d] = input.slice(0, 10).split('-');
    return `${d}/${m}/${y}`;
  }
  const date = input instanceof Date ? input : new Date(input);
  if (Number.isNaN(date.getTime())) return '';
  const dd = String(date.getDate()).padStart(2, '0');
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const yyyy = date.getFullYear();
  return `${dd}/${mm}/${yyyy}`;
}

/**
 * Convert Date (or today) to local YYYY-MM-DD string without UTC shift.
 */
export function toISODate(date = new Date()) {
  const d = date instanceof Date ? date : new Date(date);
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

/**
 * Parse YYYY-MM-DD safely into a local Date at midnight.
 */
export function parseLocalDate(isoStr) {
  if (!isoStr) return new Date();
  const [y, m, d] = isoStr.slice(0, 10).split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

/**
 * Add days to YYYY-MM-DD and return YYYY-MM-DD.
 */
export function addDaysISO(isoStr, days) {
  const d = parseLocalDate(isoStr);
  d.setDate(d.getDate() + days);
  return toISODate(d);
}

/**
 * Format month key 'YYYY-MM' into 'December 2026'.
 */
export function formatMonthLabel(monthKey) {
  if (!monthKey) return '';
  const [y, m] = monthKey.split('-').map(Number);
  const date = new Date(y, m - 1, 1);
  return date.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });
}

/**
 * Get current budget period [startISO, endISO] given:
 * - optional explicit customStartISO & customEndISO
 * - or recurring startDay (1..31, e.g. 14th to 13th of next month).
 */
export function getBudgetPeriod(refDate = new Date(), startDay = 1, customStartISO = null, customEndISO = null) {
  const d = refDate instanceof Date ? new Date(refDate.getFullYear(), refDate.getMonth(), refDate.getDate()) : parseLocalDate(refDate);
  const msPerDay = 24 * 60 * 60 * 1000;

  if (customStartISO && customEndISO && customStartISO <= customEndISO) {
    const start = parseLocalDate(customStartISO);
    const end = parseLocalDate(customEndISO);
    const totalDays = Math.max(1, Math.round((end - start) / msPerDay) + 1);
    const elapsedDays = Math.max(1, Math.min(totalDays, Math.round((d - start) / msPerDay) + 1));
    const remainingDays = Math.max(1, Math.round((end - d) / msPerDay) + 1);

    return {
      startISO: customStartISO,
      endISO: customEndISO,
      todayISO: toISODate(d),
      totalDays,
      elapsedDays,
      remainingDays,
      isCustomRange: true,
    };
  }

  const safeStartDay = Math.max(1, Math.min(31, Number(startDay) || 1));

  const clampDay = (year, month, day) => {
    const maxDay = new Date(year, month + 1, 0).getDate();
    return new Date(year, month, Math.min(day, maxDay));
  };

  let start;
  let end;

  if (d.getDate() >= safeStartDay) {
    start = clampDay(d.getFullYear(), d.getMonth(), safeStartDay);
    end = clampDay(d.getFullYear(), d.getMonth() + 1, safeStartDay);
    end.setDate(end.getDate() - 1);
  } else {
    start = clampDay(d.getFullYear(), d.getMonth() - 1, safeStartDay);
    end = clampDay(d.getFullYear(), d.getMonth(), safeStartDay);
    end.setDate(end.getDate() - 1);
  }

  const totalDays = Math.max(1, Math.round((end - start) / msPerDay) + 1);
  const elapsedDays = Math.max(1, Math.round((d - start) / msPerDay) + 1);
  const remainingDays = Math.max(1, totalDays - elapsedDays + 1);

  return {
    startISO: toISODate(start),
    endISO: toISODate(end),
    todayISO: toISODate(d),
    totalDays,
    elapsedDays,
    remainingDays,
    isCustomRange: false,
  };
}
