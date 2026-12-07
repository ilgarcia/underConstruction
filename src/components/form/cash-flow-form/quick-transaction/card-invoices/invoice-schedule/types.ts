import type { CreditCardRecord } from "@/hooks";

export interface InvoiceScheduleProps {
  card: CreditCardRecord;
  idUserWallet?: string;
  /** Only shows the items (someone else's data with "Só visualizar"). */
  readOnly?: boolean;
}
