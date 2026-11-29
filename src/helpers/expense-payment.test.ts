import {
  filterUnpaidExpenses,
  findExpensePayment,
  getPaymentMonth,
  summarizeMonthExpenses,
} from "./expense-payment";

describe("getPaymentMonth", () => {
  it("marks this month while the bill's day has not passed", () => {
    expect(getPaymentMonth(30, new Date(2026, 10, 29))).toBe("2026-11-01");
  });

  it("marks this month on the bill's own day", () => {
    expect(getPaymentMonth(29, new Date(2026, 10, 29, 18, 30))).toBe("2026-11-01");
  });

  it("moves to next month once the day passed (paying ahead)", () => {
    expect(getPaymentMonth(10, new Date(2026, 10, 29))).toBe("2026-12-01");
  });

  it("crosses the year", () => {
    expect(getPaymentMonth(5, new Date(2026, 11, 20))).toBe("2027-01-01");
  });

  it("treats day 31 as the last day of shorter months", () => {
    expect(getPaymentMonth(31, new Date(2027, 1, 28))).toBe("2027-02-01");
  });
});

describe("payments lookup", () => {
  const payments = [
    { id_expense: "a", dt_month: "2026-12-01" },
    { id_expense: "b", dt_month: "2026-11-01" },
  ];

  it("finds a payment by bill and month", () => {
    expect(findExpensePayment(payments, "a", "2026-12-01")).toBe(payments[0]);
    expect(findExpensePayment(payments, "a", "2026-11-01")).toBeUndefined();
  });

  it("keeps only the bills not paid in the month", () => {
    const expenses = [{ id_expense: "a" }, { id_expense: "b" }];
    expect(filterUnpaidExpenses(expenses, payments, "2026-12-01")).toEqual([{ id_expense: "b" }]);
    expect(filterUnpaidExpenses(expenses, payments, "2027-01-01")).toEqual(expenses);
  });
});

describe("summarizeMonthExpenses", () => {
  const expenses = [
    { id_expense: "rent", vl_day: 5, vl_amount: 1000 },
    { id_expense: "internet", vl_day: 20, vl_amount: 100 },
    { id_expense: "gym", vl_day: 25, vl_amount: 80 },
  ];
  const today = new Date(2026, 10, 15);

  it("counts bills whose day passed as paid and the rest as pending", () => {
    expect(summarizeMonthExpenses(expenses, [], today)).toEqual({ pending: 180, paid: 1000 });
  });

  it("moves a bill marked for this month to paid", () => {
    const payments = [{ id_expense: "internet", dt_month: "2026-11-01" }];
    expect(summarizeMonthExpenses(expenses, payments, today)).toEqual({ pending: 80, paid: 1100 });
  });

  it("ignores payments of other months", () => {
    const payments = [{ id_expense: "internet", dt_month: "2026-12-01" }];
    expect(summarizeMonthExpenses(expenses, payments, today)).toEqual({ pending: 180, paid: 1000 });
  });
});
