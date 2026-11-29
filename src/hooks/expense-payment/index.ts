import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { requestJson } from "@/lib/api-client";
import { cashFlowKeys } from "@/lib/query-keys";
import { toDateKey } from "@/helpers/date";
import { useCashFlowMutation } from "@/hooks/cash-flow";
import type {
  ExpensePaymentKey,
  ExpensePaymentRecord,
  UseExpensePaymentListResult,
  UseExpensePaymentToggleResult,
} from "./types";

const ENDPOINT = "/api/cash-flow/expense-payment";
const invalidate = [cashFlowKeys.expensePayments.all];

/** Payments of every fixed bill in the wallet (all months). */
function useExpensePaymentList(idUserWallet: string | undefined): UseExpensePaymentListResult {
  const query = useQuery({
    queryKey: cashFlowKeys.expensePayments.list(idUserWallet ?? ""),
    queryFn: () =>
      requestJson<ExpensePaymentRecord[]>(
        `${ENDPOINT}?wallet_id=${idUserWallet}`,
        "Failed to load expense payments",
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

/** Marks or unmarks a fixed bill as paid for a reference month. */
function useExpensePaymentToggle(): UseExpensePaymentToggleResult {
  const create = useCashFlowMutation<ExpensePaymentKey, ExpensePaymentRecord>({
    url: ENDPOINT,
    method: "POST",
    errorMessage: "Erro ao marcar a conta como paga.",
    // The paid date is the user's local day, not the server's
    toBody: (key) => ({ ...key, dt_paid: toDateKey(new Date()) }),
    invalidate,
  });
  const remove = useCashFlowMutation<ExpensePaymentKey, unknown>({
    url: ENDPOINT,
    method: "DELETE",
    errorMessage: "Erro ao desfazer o pagamento.",
    invalidate,
  });

  return {
    isToggling: create.isPending || remove.isPending,
    markPaid: create.mutateAsync,
    unmarkPaid: async (key) => {
      await remove.mutateAsync(key);
    },
  };
}

// Re-export types
export type {
  ExpensePaymentRecord,
  ExpensePaymentKey,
  UseExpensePaymentListResult,
  UseExpensePaymentToggleResult,
} from "./types";

// Internal exports
export { useExpensePaymentList, useExpensePaymentToggle };
