export interface ChartDataPoint {
  date: string;
  value: number;
}

export interface MonthlyDataPoint {
  label: string;
  /** Balance on the last day of the month. */
  value: number;
  /** Lowest balance reached during the month (usually right before payday). */
  minValue: number;
}

/** Where a projected movement comes from, matching the app's own lists. */
export type CashFlowKind = "receivable" | "expense" | "extra" | "card";

export interface CashFlowEvent {
  kind: CashFlowKind;
  description: string;
  /** Signed amount: positive comes in, negative goes out. */
  amount: number;
}

export interface DailyBalance {
  date: Date;
  value: number;
  /** Movements that fall on this day. */
  events: CashFlowEvent[];
}

export interface MonthGroup {
  total: number;
  count: number;
}

export interface MonthSummary {
  /** First day of the month. */
  month: Date;
  /** First projected day: today for the current month, the 1st for the next ones. */
  from: Date;
  to: Date;
  opening: number;
  closing: number;
  lowest: { date: Date; value: number };
  groups: Record<CashFlowKind, MonthGroup>;
  /** Largest outflows of the month, biggest first. */
  topOutflows: CashFlowEvent[];
  /** Share of the month's income already taken by its outflows (null without income). */
  committedRatio: number | null;
}

export type ChartRange = "nine-weeks" | "six-months";
