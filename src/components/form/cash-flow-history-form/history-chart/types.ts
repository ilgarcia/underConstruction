import type { HistoryRow } from "../types";

export interface HistoryChartProps {
  /** Newest month first (the chart reads them oldest first). */
  rows: HistoryRow[];
}
