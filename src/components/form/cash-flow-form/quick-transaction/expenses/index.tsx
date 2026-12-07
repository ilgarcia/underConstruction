import { useState } from "react";
import { Check } from "lucide-react";
import { toast } from "sonner";
import { ExpensesFormProps } from "./types";
import {
  useExpensesManager,
  useExpensePaymentList,
  useExpensePaymentToggle,
  type ExpensesRecord,
} from "@/hooks";
import { TransactionManager } from "@/components/form/cash-flow-form/quick-transaction/transaction-manager";
import { ActionButton } from "@/components/custom/buttons/action-button";
import { cn } from "@/lib/utils";
import { formatDateShort, parseDateKey } from "@/helpers/date";
import { findExpensePayment, getPaymentMonth } from "@/helpers/expense-payment";
import { formatMonthLong, formatMonthShort, parseMonthKey } from "@/helpers/month";

export function Expenses({
  targetLabel,
  listTitle,
  idUserWallet,
  readOnly = false,
  onSubmit,
  onEditChange,
}: ExpensesFormProps) {
  const manager = useExpensesManager(idUserWallet);
  const { payments } = useExpensePaymentList(idUserWallet);
  const { markPaid, unmarkPaid } = useExpensePaymentToggle();
  const [togglingId, setTogglingId] = useState<string | null>(null);

  const today = new Date();

  /** Payment of the occurrence the check controls (the next one not yet discounted). */
  const getCurrentPayment = (item: ExpensesRecord) => {
    const monthKey = getPaymentMonth(item.vl_day, today);
    return { monthKey, payment: findExpensePayment(payments, item.id_expense, monthKey) };
  };

  const togglePaid = async (item: ExpensesRecord) => {
    const { monthKey, payment } = getCurrentPayment(item);
    const key = { id_expense: item.id_expense, dt_month: monthKey };
    const month = formatMonthLong(parseMonthKey(monthKey));

    setTogglingId(item.id_expense);
    try {
      if (payment) {
        await unmarkPaid(key);
        toast.success(`${item.ds_description} volta a contar em ${month}.`);
      } else {
        await markPaid(key);
        toast.success(`${item.ds_description} marcada como paga em ${month}.`);
      }
    } catch (err) {
      const fallback = "Erro ao salvar o pagamento.";
      toast.error(err instanceof Error && err.message ? err.message : fallback);
    } finally {
      setTogglingId(null);
    }
  };

  const renderPaidAction = (item: ExpensesRecord) => {
    const { monthKey, payment } = getCurrentPayment(item);
    const month = formatMonthShort(parseMonthKey(monthKey));
    const label = payment ? `Desfazer pagamento de ${month}` : `Marcar como paga em ${month}`;

    return (
      <>
        {payment && (
          <span
            className={cn(
              "whitespace-nowrap border border-success px-1.5 py-0.5",
              "text-[10px] font-semibold text-success",
            )}
          >
            Pago em {formatDateShort(parseDateKey(payment.dt_paid))}
          </span>
        )}
        {!readOnly && (
          <ActionButton
            icon={<Check className="h-3 w-3" />}
            variant="outline"
            aria-pressed={Boolean(payment)}
            aria-label={label}
            title={label}
            loading={togglingId === item.id_expense}
            onClick={() => togglePaid(item)}
            className={cn(
              "h-6 w-6",
              payment
                ? "border-success bg-success text-background hover:bg-success"
                : "text-muted-foreground hover:text-foreground",
            )}
          />
        )}
      </>
    );
  };

  return (
    <TransactionManager
      targetLabel={targetLabel || "Despesas"}
      listTitle={listTitle}
      idKey="id_expense"
      manager={manager}
      readOnly={readOnly}
      onSubmit={onSubmit}
      onEditChange={onEditChange}
      rowActions={renderPaidAction}
      isRowMuted={(item) => Boolean(getCurrentPayment(item).payment)}
    />
  );
}
