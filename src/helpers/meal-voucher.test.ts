import { countBusinessDays, getNextCreditDate, summarizeMealVoucher } from "./meal-voucher";

const date = (y: number, m: number, d: number) => new Date(y, m - 1, d);

describe("getNextCreditDate", () => {
  it("uses this month while the credit day is still ahead", () => {
    expect(getNextCreditDate(10, date(2026, 12, 2))).toEqual(date(2026, 12, 10));
  });

  it("moves to next month when the credit day already came", () => {
    expect(getNextCreditDate(1, date(2026, 12, 2))).toEqual(date(2027, 1, 1));
    expect(getNextCreditDate(2, date(2026, 12, 2))).toEqual(date(2027, 1, 2));
  });

  it("clamps the day to the month's last day", () => {
    expect(getNextCreditDate(31, date(2027, 2, 10))).toEqual(date(2027, 2, 28));
  });
});

describe("countBusinessDays", () => {
  it("counts Monday to Friday from today up to the day before", () => {
    // Wed 2 Dec 2026 until Fri 1 Jan 2027: 22 weekdays
    expect(countBusinessDays(date(2026, 12, 2), date(2027, 1, 1))).toBe(22);
  });

  it("is zero over a weekend", () => {
    expect(countBusinessDays(date(2026, 12, 5), date(2026, 12, 7))).toBe(0);
  });
});

describe("summarizeMealVoucher", () => {
  it("spreads the balance over the business days left, rounding down", () => {
    const summary = summarizeMealVoucher(612.4, 1, date(2026, 12, 2));
    expect(summary.businessDays).toBe(22);
    expect(summary.daysUntilCredit).toBe(30);
    expect(summary.perDay).toBe(27.83);
    expect(summary.perCalendarDay).toBe(20.41);
  });

  it("keeps the whole balance when no business day is left", () => {
    expect(summarizeMealVoucher(50, 7, date(2026, 12, 5)).perDay).toBe(50);
  });
});
