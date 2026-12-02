import type { MissingInvoice } from "@/helpers/invoice";
import type { MonthSummary as MonthSummaryData } from "../cash-flow-chart/types";

export interface MonthSummaryProps {
  months: MonthSummaryData[];
  /** Invoices with no launched amount yet, flagged in the month they are due. */
  missingInvoices: MissingInvoice[];
  isLoading: boolean;
}

export interface MonthColumnProps {
  summary: MonthSummaryData;
  isCurrent: boolean;
  /** Cards whose invoice due this month has no launched amount yet. */
  missingCards: string[];
}
