import type {
  ReceivableRecord,
  ExpensesRecord,
  ExtraExpenseRecord,
  CreditCardRecord,
  CreditCardInvoiceRecord,
  CreditCardBalanceRecord,
} from "@/hooks";
import { formatDateShort, toYMD } from "@/helpers/date";
import { dayInMonth, getPendingRecurring, getUpcomingInvoices } from "@/helpers/invoice";
import { filterUnpaidExpenses, type ExpensePaymentRef } from "@/helpers/expense-payment";
import {
  filterUnreceivedReceivables,
  type ReceivablePaymentRef,
} from "@/helpers/receivable-payment";
import { formatMonthShort, isActiveInMonth, toMonthKey } from "@/helpers/month";
import type {
  CashFlowEvent,
  CashFlowKind,
  ChartDataPoint,
  DailyBalance,
  MonthlyDataPoint,
  MonthSummary,
} from "./types";

interface SimulationInput {
  startDate: Date;
  days: number;
  initialBalance: number;
  receivables: ReceivableRecord[];
  expenses: ExpensesRecord[];
  extraExpenses: ExtraExpenseRecord[];
  creditCards: CreditCardRecord[];
  creditCardBalances: CreditCardBalanceRecord[];
  invoices: CreditCardInvoiceRecord[];
  /** Fixed bills already paid, by reference month: skipped in that month only. */
  expensePayments?: ExpensePaymentRef[];
  /** Receivables already received, by reference month: skipped in that month only. */
  receivablePayments?: ReceivablePaymentRef[];
}

interface DayItem {
  ds_description: string;
  vl_day: number;
  vl_amount: number;
}

const MS_PER_DAY = 24 * 60 * 60 * 1000;

/** Items that fall on `date` (day 31 falls on the last day of shorter months), as events. */
function eventsOnDay<T extends DayItem>(
  items: T[],
  date: Date,
  kind: CashFlowKind,
  sign: 1 | -1,
): CashFlowEvent[] {
  return items
    .filter((i) => dayInMonth(date.getFullYear(), date.getMonth(), i.vl_day).getDate() === date.getDate())
    .map((i) => ({ kind, description: i.ds_description, amount: sign * Number(i.vl_amount) }));
}

/**
 * Projects the wallet balance day by day. Fixed bills repeat every month, except in a month they
 * were marked as paid; receivables follow their frequency, except in a month they were marked as
 * received; extra expenses follow their frequency; each card invoice
 * (launched amount + the recurring charges whose day has not passed yet) is paid on its due date,
 * moved to Monday on weekends.
 */
function simulateCashFlow({
  startDate,
  days,
  initialBalance,
  receivables,
  expenses,
  extraExpenses,
  creditCards,
  creditCardBalances,
  invoices,
  expensePayments = [],
  receivablePayments = [],
}: SimulationInput): DailyBalance[] {
  const result: DailyBalance[] = [];
  let balance = initialBalance;
  const monthsAhead = Math.ceil(days / 28) + 1;

  // Invoices to pay on each date, across every card
  const payments = new Map<string, CashFlowEvent[]>();
  for (const card of creditCards) {
    const cardCharges = creditCardBalances.filter((b) => b.id_credit_card === card.id_credit_card);

    for (const { monthKey, dueDate } of getUpcomingInvoices(card.vl_day, startDate, monthsAhead)) {
      const launched = invoices.find(
        (i) => i.id_credit_card === card.id_credit_card && i.dt_month === monthKey,
      );
      const key = toYMD(dueDate);
      // Charges whose day already passed are already in the launched amount
      const recurring = getPendingRecurring(
        cardCharges,
        monthKey,
        card.dt_day_closing,
        card.vl_day,
        startDate,
      );
      const amount = Number(launched?.vl_amount ?? 0) + recurring;
      if (amount === 0) continue;
      const event: CashFlowEvent = {
        kind: "card",
        description: `Fatura ${card.ds_description}`,
        amount: -amount,
      };
      payments.set(key, [...(payments.get(key) ?? []), event]);
    }
  }

  for (let i = 0; i < days; i++) {
    const date = new Date(startDate);
    date.setDate(startDate.getDate() + i);
    const monthKey = toMonthKey(date);

    const events = [
      ...eventsOnDay(
        filterUnreceivedReceivables(
          receivables.filter((r) => isActiveInMonth(r, monthKey)),
          receivablePayments,
          monthKey,
        ),
        date,
        "receivable",
        1,
      ),
      ...eventsOnDay(
        filterUnpaidExpenses(expenses, expensePayments, monthKey),
        date,
        "expense",
        -1,
      ),
      ...eventsOnDay(
        extraExpenses.filter((e) => isActiveInMonth(e, monthKey)),
        date,
        "extra",
        -1,
      ),
      ...(payments.get(toYMD(date)) ?? []),
    ];
    balance += events.reduce((sum, e) => sum + e.amount, 0);

    result.push({ date, value: Math.round(balance), events });
  }

  return result;
}

/** Number of days from `startDate` until the end of the month `months` months ahead. */
function daysUntilEndOfMonth(startDate: Date, months: number): number {
  const end = new Date(startDate.getFullYear(), startDate.getMonth() + months + 1, 0);
  return Math.round((end.getTime() - startDate.getTime()) / MS_PER_DAY) + 1;
}

/**
 * Number of days from `startDate` until the Sunday that closes `weeks` weeks counted from the
 * Monday of the current week, so the chart always ends on a full week.
 */
function daysUntilEndOfWeeks(startDate: Date, weeks: number): number {
  const sinceMonday = (startDate.getDay() + 6) % 7;
  return weeks * 7 - sinceMonday;
}

function toDailyPoints(daily: DailyBalance[]): ChartDataPoint[] {
  return daily.map((d) => ({ date: formatDateShort(d.date), value: d.value }));
}

/** Groups a daily projection into months: end-of-month balance and the month's lowest balance. */
function toMonthlyPoints(daily: DailyBalance[]): MonthlyDataPoint[] {
  const months = new Map<string, MonthlyDataPoint>();

  for (const d of daily) {
    const key = `${d.date.getFullYear()}-${d.date.getMonth()}`;
    const label = formatMonthShort(d.date);
    const current = months.get(key);

    if (!current) {
      months.set(key, { label, value: d.value, minValue: d.value });
    } else {
      current.value = d.value;
      current.minValue = Math.min(current.minValue, d.value);
    }
  }

  return Array.from(months.values());
}

const TOP_OUTFLOWS = 2;

/**
 * Summarizes the first `count` months of a projection by kind of movement: the current month
 * from the start date, the next ones in full (as far as the projection goes).
 */
function toMonthSummaries(
  daily: DailyBalance[],
  initialBalance: number,
  count: number,
): MonthSummary[] {
  const summaries: MonthSummary[] = [];
  let opening = initialBalance;

  for (const d of daily) {
    let current = summaries[summaries.length - 1];
    const isNewMonth =
      !current ||
      current.month.getMonth() !== d.date.getMonth() ||
      current.month.getFullYear() !== d.date.getFullYear();

    if (isNewMonth) {
      if (summaries.length === count) break;
      if (current) opening = current.closing;
      current = {
        month: new Date(d.date.getFullYear(), d.date.getMonth(), 1),
        from: d.date,
        to: d.date,
        opening,
        closing: d.value,
        lowest: { date: d.date, value: d.value },
        groups: {
          receivable: { total: 0, count: 0 },
          expense: { total: 0, count: 0 },
          extra: { total: 0, count: 0 },
          card: { total: 0, count: 0 },
        },
        topOutflows: [],
        committedRatio: null,
      };
      summaries.push(current);
    }

    current.to = d.date;
    current.closing = d.value;
    if (d.value < current.lowest.value) current.lowest = { date: d.date, value: d.value };
    for (const e of d.events) {
      current.groups[e.kind].total += Math.abs(e.amount);
      current.groups[e.kind].count += 1;
      if (e.amount < 0) current.topOutflows.push(e);
    }
  }

  return summaries.map((s) => {
    const income = s.groups.receivable.total;
    const outflow = s.groups.expense.total + s.groups.extra.total + s.groups.card.total;
    return {
      ...s,
      topOutflows: [...s.topOutflows].sort((a, b) => a.amount - b.amount).slice(0, TOP_OUTFLOWS),
      committedRatio: income > 0 ? outflow / income : null,
    };
  });
}

export {
  simulateCashFlow,
  daysUntilEndOfMonth,
  daysUntilEndOfWeeks,
  toDailyPoints,
  toMonthlyPoints,
  toMonthSummaries,
};
