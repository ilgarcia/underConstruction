interface ExpensePaymentRecord {
  id_expense_payment: string;
  id_expense: string;
  /** Reference month of the bill, "YYYY-MM-01" (not the month it was paid in). */
  dt_month: string;
  /** Day it was paid, "YYYY-MM-DD". */
  dt_paid: string;
  dt_created: string;
  dt_updated: string;
}

interface ExpensePaymentKey {
  id_expense: string;
  dt_month: string;
}

interface UseExpensePaymentListResult {
  payments: ExpensePaymentRecord[];
  isLoading: boolean;
  error: string | null;
}

interface UseExpensePaymentToggleResult {
  isToggling: boolean;
  /** Marks the bill as paid today for the reference month. */
  markPaid: (key: ExpensePaymentKey) => Promise<ExpensePaymentRecord>;
  /** Removes the payment, so the bill counts again in that month. */
  unmarkPaid: (key: ExpensePaymentKey) => Promise<void>;
}

export type {
  ExpensePaymentRecord,
  ExpensePaymentKey,
  UseExpensePaymentListResult,
  UseExpensePaymentToggleResult,
};
