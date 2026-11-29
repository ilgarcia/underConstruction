import { dayInMonth } from "./invoice";
import { toMonthKey } from "./month";

/**
 * Rules for marking a fixed bill as paid in a month.
 *
 * A payment belongs to the bill's reference month (the month of the occurrence it pays), not to
 * the month it was paid in: paying December's bill on Nov 29 is stored as December, so the
 * projection skips it only in December and the balance is not discounted twice.
 */

interface PayableExpense {
  id_expense: string;
  vl_day: number;
  vl_amount: number;
}

interface ExpensePaymentRef {
  id_expense: string;
  /** Reference month, "YYYY-MM-01". */
  dt_month: string;
}

interface MonthExpensesSummary {
  /** Bills of the month still due today or later and not marked as paid. */
  pending: number;
  /** Bills marked as paid for the month, plus the ones whose day already passed. */
  paid: number;
}

/** Midnight of `date`, so comparisons ignore the time of day. */
function startOfDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

/**
 * Month the paid check marks: the bill's next occurrence on or after `today`. This is the next
 * occurrence the projection still discounts (it starts today), so marking it removes exactly
 * that debit. Once the day passes, the check moves on to the next month.
 */
function getPaymentMonth(vlDay: number, today: Date): string {
  const day = startOfDay(today);
  const thisMonth = dayInMonth(day.getFullYear(), day.getMonth(), vlDay);
  if (thisMonth >= day) return toMonthKey(thisMonth);
  return toMonthKey(new Date(day.getFullYear(), day.getMonth() + 1, 1));
}

/** The payment of a bill for a reference month, if any. */
function findExpensePayment<T extends ExpensePaymentRef>(
  payments: T[],
  idExpense: string,
  monthKey: string,
): T | undefined {
  return payments.find((p) => p.id_expense === idExpense && p.dt_month === monthKey);
}

/** Bills not marked as paid for `monthKey`. */
function filterUnpaidExpenses<T extends { id_expense: string }>(
  expenses: T[],
  payments: ExpensePaymentRef[],
  monthKey: string,
): T[] {
  return expenses.filter((e) => !findExpensePayment(payments, e.id_expense, monthKey));
}

/**
 * Splits the current month's bills into what is left to pay and what is already paid. A bill
 * whose day already passed counts as paid, because the projection already treats it as debited.
 */
function summarizeMonthExpenses(
  expenses: PayableExpense[],
  payments: ExpensePaymentRef[],
  today: Date,
): MonthExpensesSummary {
  const day = startOfDay(today);
  const monthKey = toMonthKey(day);

  return expenses.reduce<MonthExpensesSummary>(
    (acc, e) => {
      const amount = Number(e.vl_amount);
      const due = dayInMonth(day.getFullYear(), day.getMonth(), e.vl_day);
      const isPaid = due < day || Boolean(findExpensePayment(payments, e.id_expense, monthKey));
      return isPaid
        ? { ...acc, paid: acc.paid + amount }
        : { ...acc, pending: acc.pending + amount };
    },
    { pending: 0, paid: 0 },
  );
}

export type { ExpensePaymentRef, MonthExpensesSummary, PayableExpense };
export { getPaymentMonth, findExpensePayment, filterUnpaidExpenses, summarizeMonthExpenses };
