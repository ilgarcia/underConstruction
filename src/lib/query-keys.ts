/**
 * Query keys of the /cash-flow page. Each entity has an `all` prefix so a mutation
 * can invalidate every list of that entity at once.
 */
const root = ["cash-flow"] as const;

const cashFlowKeys = {
  /** Every list the projection reads (the history lives outside this prefix). */
  all: root,
  wallet: [...root, "wallet"] as const,
  /** Someone else's wallet, read through a group (the own one stays under `wallet`). */
  walletById: (walletId: string) => [...root, "wallet", walletId] as const,
  expenses: {
    all: [...root, "expenses"] as const,
    list: (walletId: string) => [...root, "expenses", walletId] as const,
  },
  /** Fixed bills marked as paid, by reference month. */
  expensePayments: {
    all: [...root, "expense-payments"] as const,
    list: (walletId: string) => [...root, "expense-payments", walletId] as const,
  },
  extraExpenses: {
    all: [...root, "extra-expenses"] as const,
    list: (walletId: string) => [...root, "extra-expenses", walletId] as const,
  },
  receivables: {
    all: [...root, "receivables"] as const,
    list: (walletId: string) => [...root, "receivables", walletId] as const,
  },
  /** Receivables marked as received, by reference month. */
  receivablePayments: {
    all: [...root, "receivable-payments"] as const,
    list: (walletId: string) => [...root, "receivable-payments", walletId] as const,
  },
  creditCards: {
    all: [...root, "credit-cards"] as const,
    list: (walletId: string) => [...root, "credit-cards", walletId] as const,
  },
  /** Recurring charges of the cards, per card (editor) and per wallet (projection). */
  cardCharges: {
    all: [...root, "card-charges"] as const,
    byCard: (cardId: string) => [...root, "card-charges", "card", cardId] as const,
    byWallet: (walletId: string) => [...root, "card-charges", "wallet", walletId] as const,
  },
  invoices: {
    all: [...root, "invoices"] as const,
    list: (walletId: string) => [...root, "invoices", walletId] as const,
  },
  /**
   * Month history. Outside the "cash-flow" prefix on purpose: the page waits for every list
   * under that prefix before saving the month, and saving refetches only this one.
   */
  monthSnapshots: {
    all: ["month-snapshots"] as const,
    list: (walletId: string) => ["month-snapshots", walletId] as const,
  },
  /**
   * Meal voucher module. Outside the "cash-flow" prefix too: it never enters the projection,
   * so the month history must not wait for it.
   */
  mealVoucher: (walletId: string) => ["meal-voucher", walletId] as const,
  /**
   * Groups the page can show (the picker at the top). Under the "groups" prefix, so a change
   * on the group pages refreshes it, and outside "cash-flow", so the history doesn't wait.
   */
  viewOptions: ["groups", "cash-flow-view"] as const,
};

/** Query keys of the Módulos page (also read by the pages that show optional modules). */
const moduleKeys = {
  all: ["wallet-modules"] as const,
  list: (walletId: string) => ["wallet-modules", walletId] as const,
};

export { cashFlowKeys, moduleKeys };
