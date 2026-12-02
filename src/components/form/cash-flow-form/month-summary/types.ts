import type { MonthSummary as MonthSummaryData } from "../cash-flow-chart/types";

export interface MonthSummaryProps {
  months: MonthSummaryData[];
  isLoading: boolean;
}

export interface MonthColumnProps {
  summary: MonthSummaryData;
  isCurrent: boolean;
}
