import type { MonthTotalsInput } from "@/helpers/month-snapshot";

/** One month of the history: whole-month totals by kind and the closing balance. */
interface MonthSnapshotRecord {
  id_month_snapshot: string;
  id_user_wallet: string;
  /** Month, "YYYY-MM-01". */
  dt_month: string;
  vl_receivables: number;
  nr_receivables: number;
  vl_expenses: number;
  nr_expenses: number;
  vl_card: number;
  nr_card: number;
  vl_extra: number;
  nr_extra: number;
  /** Balance on the last day of the month. */
  vl_closing: number;
  /** Lowest balance seen during the month, and its day ("YYYY-MM-DD"). */
  vl_lowest: number;
  dt_lowest: string;
  dt_created: string;
  dt_updated: string;
}

type MonthSnapshotPayload = Omit<
  MonthSnapshotRecord,
  "id_month_snapshot" | "dt_created" | "dt_updated"
>;

interface UseMonthSnapshotListResult {
  /** Newest month first. */
  snapshots: MonthSnapshotRecord[];
  isLoading: boolean;
  error: string | null;
}

/** The current month as the projection summarizes it (only what the history keeps). */
interface CurrentMonth {
  /** First day of the month. */
  month: Date;
  closing: number;
  lowest: { date: Date; value: number };
}

/** What the page already has: the wallet, today, the current month and the records. */
type MonthSnapshotSyncInput = Omit<MonthTotalsInput, "monthKey"> & {
  walletId: string | undefined;
  /** The current month of the projection; undefined until it is computed. */
  month: CurrentMonth | undefined;
};

export type {
  MonthSnapshotRecord,
  MonthSnapshotPayload,
  MonthSnapshotSyncInput,
  UseMonthSnapshotListResult,
};
