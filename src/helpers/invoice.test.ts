import {
  dayInMonth,
  getChargeDateInInvoice,
  getInvoiceClosingDate,
  getPendingRecurring,
  getUpcomingInvoices,
  isInvoiceClosed,
} from "./invoice";

describe("dayInMonth", () => {
  it("clamps the day to the last day of shorter months", () => {
    expect(dayInMonth(2026, 1, 31).getDate()).toBe(28);
    expect(dayInMonth(2028, 1, 31).getDate()).toBe(29);
    expect(dayInMonth(2026, 3, 31).getDate()).toBe(30);
  });

  it("keeps days that exist in the month", () => {
    expect(dayInMonth(2026, 0, 15)).toEqual(new Date(2026, 0, 15));
  });
});

describe("getUpcomingInvoices", () => {
  it("starts with this month's invoice when it is still ahead", () => {
    // 10 Nov 2026 is a Tuesday
    const invoices = getUpcomingInvoices(10, new Date(2026, 10, 2), 2);
    expect(invoices.map((i) => i.monthKey)).toEqual(["2026-11-01", "2026-12-01"]);
    expect(invoices[0].dueDate).toEqual(new Date(2026, 10, 10));
  });

  it("skips an invoice already due before the start date", () => {
    const invoices = getUpcomingInvoices(5, new Date(2026, 10, 20), 1);
    expect(invoices[0].monthKey).toBe("2026-12-01");
  });

  it("moves a weekend due date to Monday", () => {
    // 1 Nov 2026 is a Sunday
    const [invoice] = getUpcomingInvoices(1, new Date(2026, 9, 26), 1);
    expect(invoice.monthKey).toBe("2026-11-01");
    expect(invoice.dueDate).toEqual(new Date(2026, 10, 2));
  });
});

describe("getInvoiceClosingDate", () => {
  it("closes in the month before when the closing day is after the payment day", () => {
    // Closes 25, due 1: the December invoice closes on 25 Nov 2026 (a Wednesday)
    expect(getInvoiceClosingDate("2026-12-01", 25, 1)).toEqual(new Date(2026, 10, 25));
  });

  it("closes in the due month when the closing day is before the payment day", () => {
    expect(getInvoiceClosingDate("2026-12-01", 5, 15)).toEqual(new Date(2026, 11, 4));
  });

  it("anticipates a weekend closing date to Friday", () => {
    // 25 Oct 2026 is a Sunday
    expect(getInvoiceClosingDate("2026-11-01", 25, 1)).toEqual(new Date(2026, 9, 23));
  });

  it("clamps the closing day to the month's last day", () => {
    // 28 Feb 2027 is a Sunday, anticipated to Friday the 26th
    expect(getInvoiceClosingDate("2027-03-01", 31, 5)).toEqual(new Date(2027, 1, 26));
  });
});

describe("isInvoiceClosed", () => {
  const today = new Date(2026, 10, 29);

  it("is closed once today is past the closing date", () => {
    expect(isInvoiceClosed("2026-12-01", 25, 1, today)).toBe(true);
  });

  it("is still open on the closing day and before it", () => {
    expect(isInvoiceClosed("2026-12-01", 25, 1, new Date(2026, 10, 25))).toBe(false);
    expect(isInvoiceClosed("2027-01-01", 25, 1, today)).toBe(false);
  });

  it("is never closed when the card has no closing day", () => {
    expect(isInvoiceClosed("2026-12-01", 0, 1, today)).toBe(false);
  });
});

describe("getChargeDateInInvoice", () => {
  // Closes 25, due 1: the January invoice runs from 26 Nov to 25 Dec
  it("places a day after the closing day in the month before the closing", () => {
    expect(getChargeDateInInvoice("2027-01-01", 28, 25, 1)).toEqual(new Date(2026, 10, 28));
  });

  it("places a day up to the closing day in the closing month", () => {
    expect(getChargeDateInInvoice("2027-01-01", 10, 25, 1)).toEqual(new Date(2026, 11, 10));
  });
});

describe("getPendingRecurring", () => {
  const charges = [
    { vl_day: 10, vl_amount: 100 },
    { vl_day: 28, vl_amount: 20 },
  ];

  it("keeps every charge while none of their days has passed", () => {
    expect(getPendingRecurring(charges, "2027-01-01", 25, 1, new Date(2026, 10, 26))).toBe(120);
  });

  it("keeps a charge on its own day", () => {
    expect(getPendingRecurring(charges, "2027-01-01", 25, 1, new Date(2026, 11, 10))).toBe(100);
  });

  it("drops each charge the day after it hits the open invoice", () => {
    // 29 Nov: the charge of the 28th already passed, the 10th is still ahead
    expect(getPendingRecurring(charges, "2027-01-01", 25, 1, new Date(2026, 10, 29))).toBe(100);
    expect(getPendingRecurring(charges, "2027-01-01", 25, 1, new Date(2026, 11, 11))).toBe(0);
  });

  it("is 0 once the invoice has closed", () => {
    expect(getPendingRecurring(charges, "2026-12-01", 25, 1, new Date(2026, 10, 29))).toBe(0);
  });

  it("keeps every charge on later invoices", () => {
    expect(getPendingRecurring(charges, "2027-02-01", 25, 1, new Date(2026, 11, 11))).toBe(120);
  });

  it("keeps every charge when the card has no closing day", () => {
    expect(getPendingRecurring(charges, "2026-12-01", 0, 1, new Date(2026, 10, 29))).toBe(120);
  });
});
