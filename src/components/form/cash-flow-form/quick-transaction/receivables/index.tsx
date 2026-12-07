import { useState } from "react";
import { Check } from "lucide-react";
import { toast } from "sonner";
import { ReceivablesFormProps } from "./types";
import {
  useReceivablesManager,
  useReceivablePaymentList,
  useReceivablePaymentToggle,
  type ReceivableRecord,
} from "@/hooks";
import { TransactionManager } from "@/components/form/cash-flow-form/quick-transaction/transaction-manager";
import { ActionButton } from "@/components/custom/buttons/action-button";
import { cn } from "@/lib/utils";
import { formatDateShort, parseDateKey } from "@/helpers/date";
import { findReceivablePayment, getReceiptMonth } from "@/helpers/receivable-payment";
import { formatMonthLong, formatMonthShort, parseMonthKey } from "@/helpers/month";

export function Receivables({
  targetLabel,
  listTitle,
  idUserWallet,
  readOnly = false,
  onSubmit,
  onEditChange,
}: ReceivablesFormProps) {
  const manager = useReceivablesManager(idUserWallet);
  const { payments } = useReceivablePaymentList(idUserWallet);
  const { markReceived, unmarkReceived } = useReceivablePaymentToggle();
  const [togglingId, setTogglingId] = useState<string | null>(null);

  const today = new Date();

  /**
   * Receipt of the occurrence the check controls (the next one not yet added). `monthKey` is
   * null when the receivable has no occurrence left (its months ended).
   */
  const getCurrentReceipt = (item: ReceivableRecord) => {
    const monthKey = getReceiptMonth(item, today);
    const payment = monthKey
      ? findReceivablePayment(payments, item.id_receivable, monthKey)
      : undefined;
    return { monthKey, payment };
  };

  const toggleReceived = async (item: ReceivableRecord, monthKey: string) => {
    const { payment } = getCurrentReceipt(item);
    const key = { id_receivable: item.id_receivable, dt_month: monthKey };
    const month = formatMonthLong(parseMonthKey(monthKey));

    setTogglingId(item.id_receivable);
    try {
      if (payment) {
        await unmarkReceived(key);
        toast.success(`${item.ds_description} volta a contar em ${month}.`);
      } else {
        await markReceived(key);
        toast.success(`${item.ds_description} marcado como recebido em ${month}.`);
      }
    } catch (err) {
      const fallback = "Erro ao salvar o recebimento.";
      toast.error(err instanceof Error && err.message ? err.message : fallback);
    } finally {
      setTogglingId(null);
    }
  };

  const renderReceivedAction = (item: ReceivableRecord) => {
    const { monthKey, payment } = getCurrentReceipt(item);
    if (!monthKey) return null;
    const month = formatMonthShort(parseMonthKey(monthKey));
    const label = payment
      ? `Desfazer recebimento de ${month}`
      : `Marcar como recebido em ${month}`;

    return (
      <>
        {payment && (
          <span
            className={cn(
              "whitespace-nowrap border border-success px-1.5 py-0.5",
              "text-[10px] font-semibold text-success",
            )}
          >
            Recebido em {formatDateShort(parseDateKey(payment.dt_received))}
          </span>
        )}
        {!readOnly && (
          <ActionButton
            icon={<Check className="h-3 w-3" />}
            variant="outline"
            aria-pressed={Boolean(payment)}
            aria-label={label}
            title={label}
            loading={togglingId === item.id_receivable}
            onClick={() => toggleReceived(item, monthKey)}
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
      targetLabel={targetLabel || "Recebíveis"}
      listTitle={listTitle}
      idKey="id_receivable"
      withFrequency
      manager={manager}
      readOnly={readOnly}
      onSubmit={onSubmit}
      onEditChange={onEditChange}
      rowActions={renderReceivedAction}
      isRowMuted={(item) => Boolean(getCurrentReceipt(item).payment)}
    />
  );
}
