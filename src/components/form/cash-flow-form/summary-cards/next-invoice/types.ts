import type { CreditCardRecord } from "@/hooks/credit-card/types";
import type { UseCardInvoiceScheduleResult } from "@/hooks";

export interface NextInvoiceProps {
  creditCards: CreditCardRecord[];
  getSchedule: UseCardInvoiceScheduleResult["getSchedule"];
}
