import type { MonthSnapshotRecord } from "@/hooks";

/** One month of the history as the screen shows it. */
export interface HistoryRow {
  snapshot: MonthSnapshotRecord;
  /** First day of the month. */
  month: Date;
  /** Whether the month is still going (its row keeps changing until it ends). */
  isCurrent: boolean;
  /** Closing balance minus the month before's; null for the oldest month. */
  change: number | null;
}
