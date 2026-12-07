import {
  filterUnreceivedReceivables,
  findReceivablePayment,
  getReceiptMonth,
  summarizeMonthReceivables,
} from "./receivable-payment";

const monthly = { dt_start_month: "2026-01-01", nr_months: null, ds_frequency: "monthly" as const };

describe("getReceiptMonth", () => {
  it("marks this month while the receivable's day has not passed", () => {
    expect(getReceiptMonth({ ...monthly, vl_day: 30 }, new Date(2026, 10, 29))).toBe("2026-11-01");
  });

  it("marks this month on the receivable's own day", () => {
    expect(getReceiptMonth({ ...monthly, vl_day: 29 }, new Date(2026, 10, 29, 18, 30))).toBe(
      "2026-11-01",
    );
  });

  it("moves to next month once the day passed (receiving ahead)", () => {
    expect(getReceiptMonth({ ...monthly, vl_day: 5 }, new Date(2026, 10, 29))).toBe("2026-12-01");
  });

  it("crosses the year", () => {
    expect(getReceiptMonth({ ...monthly, vl_day: 5 }, new Date(2026, 11, 20))).toBe("2027-01-01");
  });

  it("treats day 31 as the last day of shorter months", () => {
    expect(getReceiptMonth({ ...monthly, vl_day: 31 }, new Date(2027, 1, 28))).toBe("2027-02-01");
  });

  it("waits for the start month of a receivable that has not started", () => {
    const item = { ...monthly, dt_start_month: "2027-02-01", vl_day: 10 };
    expect(getReceiptMonth(item, new Date(2026, 10, 29))).toBe("2027-02-01");
  });

  it("jumps to next year's month for a yearly receivable", () => {
    const item = {
      dt_start_month: "2026-03-01",
      nr_months: null,
      ds_frequency: "yearly" as const,
      vl_day: 15,
    };
    expect(getReceiptMonth(item, new Date(2026, 10, 29))).toBe("2027-03-01");
  });

  it("returns null once a receivable with a month count ended", () => {
    const item = { ...monthly, dt_start_month: "2026-09-01", nr_months: 3, vl_day: 10 };
    expect(getReceiptMonth(item, new Date(2026, 10, 9))).toBe("2026-11-01");
    expect(getReceiptMonth(item, new Date(2026, 10, 29))).toBeNull();
  });
});

describe("receipts lookup", () => {
  const payments = [
    { id_receivable: "a", dt_month: "2026-12-01" },
    { id_receivable: "b", dt_month: "2026-11-01" },
  ];

  it("finds a receipt by receivable and month", () => {
    expect(findReceivablePayment(payments, "a", "2026-12-01")).toBe(payments[0]);
    expect(findReceivablePayment(payments, "a", "2026-11-01")).toBeUndefined();
  });

  it("keeps only the receivables not received in the month", () => {
    const receivables = [{ id_receivable: "a" }, { id_receivable: "b" }];
    expect(filterUnreceivedReceivables(receivables, payments, "2026-12-01")).toEqual([
      { id_receivable: "b" },
    ]);
    expect(filterUnreceivedReceivables(receivables, payments, "2027-01-01")).toEqual(receivables);
  });
});

describe("summarizeMonthReceivables", () => {
  const receivables = [
    { ...monthly, id_receivable: "salary", vl_day: 5, vl_amount: 5000 },
    { ...monthly, id_receivable: "rent", vl_day: 20, vl_amount: 800 },
    { ...monthly, id_receivable: "freela", vl_day: 25, vl_amount: 300 },
    { ...monthly, id_receivable: "later", vl_day: 25, vl_amount: 999, dt_start_month: "2027-01-01" },
  ];
  const today = new Date(2026, 10, 15);

  it("counts receivables whose day passed as received and the rest as pending", () => {
    expect(summarizeMonthReceivables(receivables, [], today)).toEqual({
      pending: 1100,
      received: 5000,
    });
  });

  it("moves a receivable marked for this month to received", () => {
    const payments = [{ id_receivable: "rent", dt_month: "2026-11-01" }];
    expect(summarizeMonthReceivables(receivables, payments, today)).toEqual({
      pending: 300,
      received: 5800,
    });
  });

  it("ignores receipts of other months", () => {
    const payments = [{ id_receivable: "rent", dt_month: "2026-12-01" }];
    expect(summarizeMonthReceivables(receivables, payments, today)).toEqual({
      pending: 1100,
      received: 5000,
    });
  });
});
