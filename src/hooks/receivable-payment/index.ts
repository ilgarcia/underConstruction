import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { requestJson } from "@/lib/api-client";
import { cashFlowKeys } from "@/lib/query-keys";
import { toDateKey } from "@/helpers/date";
import { useCashFlowMutation } from "@/hooks/cash-flow";
import type {
  ReceivablePaymentKey,
  ReceivablePaymentRecord,
  UseReceivablePaymentListResult,
  UseReceivablePaymentToggleResult,
} from "./types";

const ENDPOINT = "/api/cash-flow/receivable-payment";
const invalidate = [cashFlowKeys.receivablePayments.all];

/** Receipts of every receivable in the wallet (all months). */
function useReceivablePaymentList(
  idUserWallet: string | undefined,
): UseReceivablePaymentListResult {
  const query = useQuery({
    queryKey: cashFlowKeys.receivablePayments.list(idUserWallet ?? ""),
    queryFn: () =>
      requestJson<ReceivablePaymentRecord[]>(
        `${ENDPOINT}?wallet_id=${idUserWallet}`,
        "Failed to load receivable payments",
      ),
    enabled: Boolean(idUserWallet),
  });
  // Stable empty array while loading, so memoized readers don't recompute every render
  const payments = useMemo(() => query.data ?? [], [query.data]);

  return {
    payments,
    isLoading: query.isLoading,
    error: query.error?.message ?? null,
  };
}

/** Marks or unmarks a receivable as received for a reference month. */
function useReceivablePaymentToggle(): UseReceivablePaymentToggleResult {
  const create = useCashFlowMutation<ReceivablePaymentKey, ReceivablePaymentRecord>({
    url: ENDPOINT,
    method: "POST",
    errorMessage: "Erro ao marcar o recebível como recebido.",
    // The received date is the user's local day, not the server's
    toBody: (key) => ({ ...key, dt_received: toDateKey(new Date()) }),
    invalidate,
  });
  const remove = useCashFlowMutation<ReceivablePaymentKey, unknown>({
    url: ENDPOINT,
    method: "DELETE",
    errorMessage: "Erro ao desfazer o recebimento.",
    invalidate,
  });

  return {
    isToggling: create.isPending || remove.isPending,
    markReceived: create.mutateAsync,
    unmarkReceived: async (key) => {
      await remove.mutateAsync(key);
    },
  };
}

// Re-export types
export type {
  ReceivablePaymentRecord,
  ReceivablePaymentKey,
  UseReceivablePaymentListResult,
  UseReceivablePaymentToggleResult,
} from "./types";

// Internal exports
export { useReceivablePaymentList, useReceivablePaymentToggle };
