/**
 * Month history ("histórico do mês"): the totals of one month by kind of movement, saved while
 * the month is current and frozen once it ends. The app works with real values only, so the
 * totals come from the same records the projection uses, over the whole month.
 */
import { getPendingRecurring } from "@/helpers/invoice";
import { addMonths, isActiveInMonth, toMonthKey, type MonthlyFrequency } from "@/helpers/month";

interface AmountItem {
  vl_amount: number;
}

interface SnapshotCard {
  id_credit_card: string;
  /** Payment day. */
  vl_day: number;
  dt_day_closing: number | null;
}

interface SnapshotCardCharge extends AmountItem {
  id_credit_card: string;
  vl_day: number;
}

interface SnapshotInvoice extends AmountItem {
  id_credit_card: string;
  /** Due month, "YYYY-MM-01". */
  dt_month: string;
}

interface MonthGroupTotal {
  total: number;
  count: number;
}

/** Whole-month totals, one per kind of movement. */
interface MonthTotals {
  receivables: MonthGroupTotal;
  expenses: MonthGroupTotal;
  card: MonthGroupTotal;
  extra: MonthGroupTotal;
}

interface MonthTotalsInput {
  /** Month to sum, "YYYY-MM-01". */
  monthKey: string;
  /** Today, to leave out card charges already inside the launched invoice. */
  today: Date;
  receivables: Array<AmountItem & MonthlyFrequency>;
  expenses: AmountItem[];
  extraExpenses: Array<AmountItem & MonthlyFrequency>;
  creditCards: SnapshotCard[];
  creditCardBalances: SnapshotCardCharge[];
  invoices: SnapshotInvoice[];
}

function roundCents(value: number): number {
  return Math.round(value * 100) / 100;
}

function sumGroup(items: AmountItem[]): MonthGroupTotal {
  const total = items.reduce((sum, item) => sum + Number(item.vl_amount), 0);
  return { total: roundCents(total), count: items.length };
}

/**
 * Totals of `monthKey` in full, from the 1st to the last day. Unlike the projection, fixed
 * bills already marked as paid still count: the history shows the whole month. Each card
 * counts the invoice due in the month: the launched amount plus the recurring charges still
 * to come, the same amount the projection pays.
 */
function sumMonthTotals({
  monthKey,
  today,
  receivables,
  expenses,
  extraExpenses,
  creditCards,
  creditCardBalances,
  invoices,
}: MonthTotalsInput): MonthTotals {
  const cardAmounts = creditCards
    .map((card) => {
      const launched = invoices.find(
        (i) => i.id_credit_card === card.id_credit_card && i.dt_month === monthKey,
      );
      const charges = creditCardBalances.filter((c) => c.id_credit_card === card.id_credit_card);
      const recurring = getPendingRecurring(
        charges,
        monthKey,
        card.dt_day_closing,
        card.vl_day,
        today,
      );
      return { vl_amount: Number(launched?.vl_amount ?? 0) + recurring };
    })
    .filter((invoice) => invoice.vl_amount > 0);

  return {
    receivables: sumGroup(receivables.filter((r) => isActiveInMonth(r, monthKey))),
    expenses: sumGroup(expenses),
    card: sumGroup(cardAmounts),
    extra: sumGroup(extraExpenses.filter((e) => isActiveInMonth(e, monthKey))),
  };
}

/**
 * Whether the API may still write the month `monthKey`, by the server's clock. The browser
 * sends its own current month, which can be one month off the server's near midnight (the
 * server runs on UTC), so the month before and after the server's are accepted too. Older
 * months are closed for good.
 */
function isWritableMonth(monthKey: string, now: Date): boolean {
  const current = toMonthKey(now);
  return [addMonths(current, -1), current, addMonths(current, 1)].includes(monthKey);
}

interface LowestPoint {
  value: number;
  /** "YYYY-MM-DD" */
  date: string;
}

/**
 * The lowest balance of a month is only known from the day it is seen: each save projects from
 * today on. Keeping the lower of the saved and the new point records the lowest seen in the month.
 */
function keepLowest(saved: LowestPoint | null, incoming: LowestPoint): LowestPoint {
  return saved && saved.value <= incoming.value ? saved : incoming;
}

export type { MonthGroupTotal, MonthTotals, MonthTotalsInput, LowestPoint };
export { sumMonthTotals, isWritableMonth, keepLowest };
