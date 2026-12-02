/**
 * Meal voucher math. The voucher is credited once a month on `day` (clamped to the month's
 * last day) and its balance is spread over the business days left until the next credit.
 */

/** Credit date of the month of `year`/`month`, clamped to the month's last day. */
function creditDateIn(year: number, month: number, day: number): Date {
  const lastDay = new Date(year, month + 1, 0).getDate();
  return new Date(year, month, Math.min(day, lastDay));
}

/** Next credit after today (a credit falling today counts as already received). */
function getNextCreditDate(day: number, today: Date): Date {
  const thisMonth = creditDateIn(today.getFullYear(), today.getMonth(), day);
  const start = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  return thisMonth > start
    ? thisMonth
    : creditDateIn(today.getFullYear(), today.getMonth() + 1, day);
}

/** Monday to Friday from today (inclusive) up to the day before `until`. */
function countBusinessDays(today: Date, until: Date): number {
  const cursor = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  let count = 0;
  while (cursor < until) {
    const weekday = cursor.getDay();
    if (weekday !== 0 && weekday !== 6) count += 1;
    cursor.setDate(cursor.getDate() + 1);
  }
  return count;
}

/** Days between today and `until`, counting calendar days. */
function countDaysUntil(today: Date, until: Date): number {
  const start = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  return Math.round((until.getTime() - start.getTime()) / 86_400_000);
}

interface MealVoucherSummary {
  nextCredit: Date;
  daysUntilCredit: number;
  businessDays: number;
  /** Balance per business day left; the whole balance when no business day is left. */
  perDay: number;
  /** Balance per calendar day left (weekends included). */
  perCalendarDay: number;
}

function summarizeMealVoucher(balance: number, day: number, today: Date): MealVoucherSummary {
  const nextCredit = getNextCreditDate(day, today);
  const businessDays = countBusinessDays(today, nextCredit);
  const daysUntilCredit = countDaysUntil(today, nextCredit);
  const perDay = businessDays > 0 ? balance / businessDays : balance;
  const perCalendarDay = daysUntilCredit > 0 ? balance / daysUntilCredit : balance;
  const toCents = (value: number) => Math.floor(value * 100) / 100;
  return {
    nextCredit,
    daysUntilCredit,
    businessDays,
    perDay: toCents(perDay),
    perCalendarDay: toCents(perCalendarDay),
  };
}

export type { MealVoucherSummary };
export { getNextCreditDate, countBusinessDays, summarizeMealVoucher };
