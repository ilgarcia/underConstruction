import type { HistoryRow } from "../types";

export interface HistoryTableProps {
  /** Newest month first. */
  rows: HistoryRow[];
}
