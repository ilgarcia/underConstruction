interface ReceivablePaymentRecord {
  id_receivable_payment: string;
  id_receivable: string;
  /** Reference month of the receivable, "YYYY-MM-01" (not the month it came in). */
  dt_month: string;
  /** Day it was received, "YYYY-MM-DD". */
  dt_received: string;
  dt_created: string;
  dt_updated: string;
}

interface ReceivablePaymentKey {
  id_receivable: string;
  dt_month: string;
}

interface UseReceivablePaymentListResult {
  payments: ReceivablePaymentRecord[];
  isLoading: boolean;
  error: string | null;
}

interface UseReceivablePaymentToggleResult {
  isToggling: boolean;
  /** Marks the receivable as received today for the reference month. */
  markReceived: (key: ReceivablePaymentKey) => Promise<ReceivablePaymentRecord>;
  /** Removes the receipt, so the receivable counts again in that month. */
  unmarkReceived: (key: ReceivablePaymentKey) => Promise<void>;
}

export type {
  ReceivablePaymentRecord,
  ReceivablePaymentKey,
  UseReceivablePaymentListResult,
  UseReceivablePaymentToggleResult,
};
