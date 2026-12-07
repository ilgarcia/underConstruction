import { dayInMonth } from "./invoice";
import { addMonths, isActiveInMonth, toMonthKey, type MonthlyFrequency } from "./month";

/**
 * Rules for marking a receivable as received in a month (same idea as the paid fixed bills).
 *
 * A receipt belongs to the receivable's reference month (the month of the occurrence it
 * receives), not to the month the money came in: receiving December's salary on Nov 30 is stored
 * as December, so the projection skips it only in December and the balance (which already has
 * the money) does not count it twice.
 */

interface ReceivableOccurrence extends MonthlyFrequency {
  id_receivable: string;
  vl_day: number;
  vl_amount: number;
}

interface ReceivablePaymentRef {
  id_receivable: string;
  /** Reference month, "YYYY-MM-01". */
  dt_month: string;
}

interface MonthReceivablesSummary {
  /** Receivables of the month still due today or later and not marked as received. */
  pending: number;
  /** Receivables marked as received for the month, plus the ones whose day already passed. */
  received: number;
}

/** How far ahead to look for the next occurrence (a yearly item repeats within 12 months). */
const MONTHS_TO_SEARCH = 13;

/** Midnight of `date`, so comparisons ignore the time of day. */
function startOfDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

/**
 * Month the received check marks: the receivable's next occurrence on or after `today`, within
 * its frequency. This is the next occurrence the projection still adds (it starts today), so
 * marking it removes exactly that credit. `null` when there is no occurrence left (it ended).
 */
function getReceiptMonth(
  item: MonthlyFrequency & { vl_day: number },
  today: Date,
): string | null {
  const day = startOfDay(today);
  const currentKey = toMonthKey(day);

  for (let offset = 0; offset < MONTHS_TO_SEARCH; offset++) {
    const monthKey = addMonths(currentKey, offset);
    if (!isActiveInMonth(item, monthKey)) continue;
    const due = dayInMonth(day.getFullYear(), day.getMonth() + offset, item.vl_day);
    if (due >= day) return monthKey;
  }
  return null;
}

/** The receipt of a receivable for a reference month, if any. */
function findReceivablePayment<T extends ReceivablePaymentRef>(
  payments: T[],
  idReceivable: string,
  monthKey: string,
): T | undefined {
  return payments.find((p) => p.id_receivable === idReceivable && p.dt_month === monthKey);
}

/** Receivables not marked as received for `monthKey`. */
function filterUnreceivedReceivables<T extends { id_receivable: string }>(
  receivables: T[],
  payments: ReceivablePaymentRef[],
  monthKey: string,
): T[] {
  return receivables.filter((r) => !findReceivablePayment(payments, r.id_receivable, monthKey));
}

/**
 * Splits the current month's receivables into what is still to come and what already came in.
 * A receivable whose day already passed counts as received, because the projection already
 * treats it as credited.
 */
function summarizeMonthReceivables(
  receivables: ReceivableOccurrence[],
  payments: ReceivablePaymentRef[],
  today: Date,
): MonthReceivablesSummary {
  const day = startOfDay(today);
  const monthKey = toMonthKey(day);

  return receivables
    .filter((r) => isActiveInMonth(r, monthKey))
    .reduce<MonthReceivablesSummary>(
      (acc, r) => {
        const amount = Number(r.vl_amount);
        const due = dayInMonth(day.getFullYear(), day.getMonth(), r.vl_day);
        const isReceived =
          due < day || Boolean(findReceivablePayment(payments, r.id_receivable, monthKey));
        return isReceived
          ? { ...acc, received: acc.received + amount }
          : { ...acc, pending: acc.pending + amount };
      },
      { pending: 0, received: 0 },
    );
}

export type { MonthReceivablesSummary, ReceivableOccurrence, ReceivablePaymentRef };
export {
  getReceiptMonth,
  findReceivablePayment,
  filterUnreceivedReceivables,
  summarizeMonthReceivables,
};
