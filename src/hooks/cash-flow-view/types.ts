import type { GroupModuleKey } from "@/helpers/groups";
import type { WalletRecord } from "@/hooks/wallet/types";
import type { ReceivableRecord } from "@/hooks/receivables/types";
import type { ExpensesRecord } from "@/hooks/expenses/types";
import type { ExtraExpenseRecord } from "@/hooks/extra-expenses/types";
import type { CreditCardRecord } from "@/hooks/credit-card/types";
import type { CreditCardInvoiceRecord } from "@/hooks/credit-card-invoice/types";
import type { CreditCardBalanceRecord } from "@/hooks/credit-card-balance/types";
import type { ExpensePaymentRecord } from "@/hooks/expense-payment/types";
import type { ReceivablePaymentRecord } from "@/hooks/receivable-payment/types";

/** One active person of a group, as the picker lists them. */
interface CashFlowViewPerson {
  id_user: string;
  /** "Você" for the viewer, else the name (or e-mail). */
  ds_name: string;
  /** Null until the person opens the Fluxo de Caixa for the first time. */
  id_user_wallet: string | null;
  is_self: boolean;
}

/** A group that shares the Fluxo de Caixa with the viewer. */
interface CashFlowViewGroup {
  id_group: string;
  ds_name: string;
  ds_modules: GroupModuleKey[];
  /** The viewer has "Pode editar" in this group. */
  can_edit: boolean;
  /** Active people, the viewer first. */
  members: CashFlowViewPerson[];
}

/** GET /api/cash-flow/view-options */
interface CashFlowViewOptions {
  groups: CashFlowViewGroup[];
}

/** What the picker at the top of the Fluxo de Caixa has chosen. */
type CashFlowViewSelection =
  | { kind: "self" }
  | { kind: "group"; id_group: string }
  | { kind: "member"; id_group: string; id_user: string };

/** The chosen view, resolved against the groups the viewer is in today. */
interface CashFlowView {
  /** Falls back to "self" when the chosen group or person is gone. */
  selection: CashFlowViewSelection;
  /** Text of the picker button: "Só eu", "Casa: grupo todo", "Casa: Ana". */
  label: string;
  /** Wallets summed on the page (people without a wallet yet are left out). */
  walletIds: string[];
  /** Wallet the editors write to; null when nothing can be changed here. */
  editWalletId: string | null;
  /** The viewer's own data. */
  isSelf: boolean;
  /** The group of the chosen view (null for "Só eu"). */
  group: CashFlowViewGroup | null;
  /** The person of a "member" view. */
  person: CashFlowViewPerson | null;
  isLoading: boolean;
}

interface UseCashFlowViewOptionsResult {
  groups: CashFlowViewGroup[];
  isLoading: boolean;
  error: string | null;
}

interface UseCashFlowWalletsResult {
  wallets: WalletRecord[];
  /** Sum of the balances of every wallet. */
  totalBalance: number;
  /** True until every wallet has arrived. */
  isLoading: boolean;
}

/** The lists the projection reads, summed over several wallets. */
interface UseCashFlowViewDataResult {
  receivables: ReceivableRecord[];
  expenses: ExpensesRecord[];
  extraExpenses: ExtraExpenseRecord[];
  creditCards: CreditCardRecord[];
  invoices: CreditCardInvoiceRecord[];
  creditCardBalances: CreditCardBalanceRecord[];
  expensePayments: ExpensePaymentRecord[];
  receivablePayments: ReceivablePaymentRecord[];
}

export type {
  CashFlowViewPerson,
  CashFlowViewGroup,
  CashFlowViewOptions,
  CashFlowViewSelection,
  CashFlowView,
  UseCashFlowViewOptionsResult,
  UseCashFlowWalletsResult,
  UseCashFlowViewDataResult,
};
