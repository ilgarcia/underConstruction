import type { ExpensesRecord } from "@/hooks";
import type { TransactionData } from "../transaction-manager/schema";
import type { EditChangeHandler } from "../transaction-manager/types";

export interface ExpensesFormProps {
  targetLabel: string;
  listTitle?: string;
  idUserWallet?: string;
  /** Only shows the items (someone else's data with "Só visualizar"). */
  readOnly?: boolean;
  onSubmit?: (data: TransactionData) => void;
  onClose?: () => void;
  onEditChange?: EditChangeHandler<ExpensesRecord>;
}
