import { isWritableMonth, keepLowest, sumMonthTotals } from "./month-snapshot";

const base = {
  monthKey: "2026-12-01",
  today: new Date(2026, 11, 2),
  receivables: [],
  expenses: [],
  extraExpenses: [],
  creditCards: [],
  creditCardBalances: [],
  invoices: [],
};

describe("sumMonthTotals", () => {
  it("counts only receivables and extras active in the month", () => {
    const totals = sumMonthTotals({
      ...base,
      receivables: [
        { vl_amount: 5000, dt_start_month: "2026-01-01", nr_months: null },
        { vl_amount: 900, dt_start_month: "2027-01-01", nr_months: null },
      ],
      extraExpenses: [
        { vl_amount: 300, dt_start_month: "2026-10-01", nr_months: 3 },
        { vl_amount: 100, dt_start_month: "2026-10-01", nr_months: 2 },
        { vl_amount: 1200, dt_start_month: "2025-12-01", nr_months: null, ds_frequency: "yearly" },
      ],
    });

    expect(totals.receivables).toEqual({ total: 5000, count: 1 });
    expect(totals.extra).toEqual({ total: 1500, count: 2 });
  });

  it("counts every fixed bill, paid or not", () => {
    const totals = sumMonthTotals({
      ...base,
      expenses: [{ vl_amount: 1500.5 }, { vl_amount: 99.9 }],
    });

    expect(totals.expenses).toEqual({ total: 1600.4, count: 2 });
  });

  it("sums the invoice due in the month with the charges still to come", () => {
    const totals = sumMonthTotals({
      ...base,
      creditCards: [
        { id_credit_card: "a", vl_day: 15, dt_day_closing: 5 },
        { id_credit_card: "b", vl_day: 10, dt_day_closing: 1 },
      ],
      // Card a closes on Dec 4 (Dec 5 is a Saturday): a charge on day 3 is still to come
      creditCardBalances: [{ id_credit_card: "a", vl_day: 3, vl_amount: 50 }],
      invoices: [
        { id_credit_card: "a", dt_month: "2026-12-01", vl_amount: 1000 },
        { id_credit_card: "a", dt_month: "2027-01-01", vl_amount: 700 },
      ],
    });

    // Card b has nothing launched in December, so it does not count
    expect(totals.card).toEqual({ total: 1050, count: 1 });
  });
});

describe("isWritableMonth", () => {
  const now = new Date(2026, 11, 2);

  it("accepts the server's month and the ones next to it", () => {
    expect(isWritableMonth("2026-12-01", now)).toBe(true);
    expect(isWritableMonth("2026-11-01", now)).toBe(true);
    expect(isWritableMonth("2027-01-01", now)).toBe(true);
  });

  it("refuses older months, which are closed", () => {
    expect(isWritableMonth("2026-10-01", now)).toBe(false);
  });
});

describe("keepLowest", () => {
  it("keeps the saved point when it is lower", () => {
    const saved = { value: -200, date: "2026-12-05" };
    expect(keepLowest(saved, { value: 100, date: "2026-12-20" })).toBe(saved);
  });

  it("takes the new point when it is lower or nothing was saved", () => {
    const incoming = { value: -300, date: "2026-12-20" };
    expect(keepLowest({ value: -200, date: "2026-12-05" }, incoming)).toBe(incoming);
    expect(keepLowest(null, incoming)).toBe(incoming);
  });
});
