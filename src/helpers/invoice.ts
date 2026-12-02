import { getEffectiveClosingDate, getEffectivePaymentDate } from "./date";
import { toMonthKey } from "./month";

interface UpcomingInvoice {
  /** Due month as "YYYY-MM-01", the key used by tbl_credit_card_invoices. */
  monthKey: string;
  /** Payment date, moved to Monday when it falls on a weekend. */
  dueDate: Date;
}

/** The given day in a month, clamped to the month's last day (31 -> 28 in February). */
function dayInMonth(year: number, month: number, day: number): Date {
  const lastDay = new Date(year, month + 1, 0).getDate();
  return new Date(year, month, Math.min(day, lastDay));
}

/**
 * The next `count` invoices of a card, starting with the first one due on or after `startDate`.
 */
function getUpcomingInvoices(
  paymentDay: number,
  startDate: Date,
  count: number,
): UpcomingInvoice[] {
  const invoices: UpcomingInvoice[] = [];
  const year = startDate.getFullYear();
  const month = startDate.getMonth();

  for (let offset = 0; invoices.length < count; offset++) {
    const dueDate = getEffectivePaymentDate(dayInMonth(year, month + offset, paymentDay));
    if (dueDate < startDate) continue;
    invoices.push({ monthKey: toMonthKey(new Date(year, month + offset, 1)), dueDate });
  }

  return invoices;
}

/**
 * Closing date of the invoice due in `dueMonthKey` ("YYYY-MM-01"), anticipated to Friday on
 * weekends. It falls in the due month when the closing day comes before the payment day
 * (closes 5, due 15), otherwise in the month before (closes 25, due 1).
 */
function getInvoiceClosingDate(dueMonthKey: string, closingDay: number, paymentDay: number): Date {
  const [year, month] = dueMonthKey.split("-").map(Number);
  const closingMonth = closingDay < paymentDay ? month - 1 : month - 2;
  return getEffectiveClosingDate(dayInMonth(year, closingMonth, closingDay));
}

/**
 * Whether the invoice due in `dueMonthKey` has already closed on `today`. A closed invoice
 * already holds its recurring charges in the launched amount, so they must not be added again.
 * Cards without a closing day are never treated as closed.
 */
function isInvoiceClosed(
  dueMonthKey: string,
  closingDay: number | null | undefined,
  paymentDay: number,
  today: Date,
): boolean {
  if (!closingDay) return false;
  return today > getInvoiceClosingDate(dueMonthKey, closingDay, paymentDay);
}

interface RecurringCharge {
  /** Day of the month the charge hits the card. */
  vl_day: number;
  vl_amount: number;
}

/**
 * Date a recurring charge hits the invoice due in `dueMonthKey`: the day inside the invoice's
 * cycle, which runs from the day after the previous closing up to this invoice's closing.
 */
function getChargeDateInInvoice(
  dueMonthKey: string,
  chargeDay: number,
  closingDay: number,
  paymentDay: number,
): Date {
  const closing = getInvoiceClosingDate(dueMonthKey, closingDay, paymentDay);
  const sameMonth = dayInMonth(closing.getFullYear(), closing.getMonth(), chargeDay);
  return sameMonth <= closing
    ? sameMonth
    : dayInMonth(closing.getFullYear(), closing.getMonth() - 1, chargeDay);
}

/**
 * Sum of the recurring charges still to come on the invoice due in `dueMonthKey`. A charge whose
 * day has already passed (before `today`) is left out: it is already in the launched amount the
 * user typed from the card's statement. Once the invoice closes, every charge has passed, so the
 * sum is 0. Cards without a closing day keep every charge.
 */
function getPendingRecurring(
  charges: RecurringCharge[],
  dueMonthKey: string,
  closingDay: number | null | undefined,
  paymentDay: number,
  today: Date,
): number {
  return charges
    .filter(
      (c) =>
        !closingDay ||
        getChargeDateInInvoice(dueMonthKey, c.vl_day, closingDay, paymentDay) >= today,
    )
    .reduce((sum, c) => sum + Number(c.vl_amount), 0);
}

interface InvoiceCard {
  id_credit_card: string;
  ds_description: string;
  /** Payment day. */
  vl_day: number;
}

interface LaunchedInvoice {
  id_credit_card: string;
  /** Due month, "YYYY-MM-01". */
  dt_month: string;
}

interface MissingInvoice {
  idCreditCard: string;
  cardName: string;
  /** Due month as "YYYY-MM-01". */
  monthKey: string;
  dueDate: Date;
}

/**
 * Invoices due from `startDate` through `endDate` with no launched amount yet. The user types
 * each month's invoice by hand, so a month that enters the projection window without one is
 * projected with the recurring charges only and needs a reminder. A launched 0 counts as launched.
 */
function getMissingInvoices(
  cards: InvoiceCard[],
  launched: LaunchedInvoice[],
  startDate: Date,
  endDate: Date,
): MissingInvoice[] {
  const months =
    (endDate.getFullYear() - startDate.getFullYear()) * 12 +
    (endDate.getMonth() - startDate.getMonth()) +
    2;
  const missing: MissingInvoice[] = [];

  for (const card of cards) {
    for (const { monthKey, dueDate } of getUpcomingInvoices(card.vl_day, startDate, months)) {
      if (dueDate > endDate) break;
      const isLaunched = launched.some(
        (i) => i.id_credit_card === card.id_credit_card && i.dt_month === monthKey,
      );
      if (isLaunched) continue;
      missing.push({
        idCreditCard: card.id_credit_card,
        cardName: card.ds_description,
        monthKey,
        dueDate,
      });
    }
  }

  return missing.sort((a, b) => a.dueDate.getTime() - b.dueDate.getTime());
}

export type { UpcomingInvoice, RecurringCharge, MissingInvoice };
export {
  dayInMonth,
  getUpcomingInvoices,
  getInvoiceClosingDate,
  isInvoiceClosed,
  getChargeDateInInvoice,
  getPendingRecurring,
  getMissingInvoices,
};
