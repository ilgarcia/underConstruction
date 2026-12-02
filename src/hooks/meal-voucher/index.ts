import { useQuery } from "@tanstack/react-query";
import { requestJson } from "@/lib/api-client";
import { cashFlowKeys } from "@/lib/query-keys";
import { useCashFlowMutation } from "@/hooks/cash-flow";
import type {
  MealVoucherChanges,
  MealVoucherRecord,
  UseMealVoucherResult,
  UseMealVoucherUpdateResult,
} from "./types";

const ENDPOINT = "/api/cash-flow/meal-voucher";

/** The wallet's meal voucher. Only loads while the module is on. */
function useMealVoucher(idUserWallet: string | undefined, enabled: boolean): UseMealVoucherResult {
  const query = useQuery({
    queryKey: cashFlowKeys.mealVoucher(idUserWallet ?? ""),
    queryFn: () =>
      requestJson<MealVoucherRecord | null>(
        `${ENDPOINT}?wallet_id=${idUserWallet}`,
        "Failed to load meal voucher",
      ),
    enabled: enabled && Boolean(idUserWallet),
  });

  return {
    mealVoucher: query.data ?? null,
    isLoading: query.isLoading,
    error: query.error?.message ?? null,
  };
}

/** Saves one or more fields; the saved row goes straight into the cache. */
function useMealVoucherUpdate(): UseMealVoucherUpdateResult {
  const mutation = useCashFlowMutation<
    MealVoucherChanges & { id_user_wallet: string },
    MealVoucherRecord
  >({
    url: ENDPOINT,
    method: "PUT",
    errorMessage: "Failed to save meal voucher",
    onSuccess: (saved, { id_user_wallet }, queryClient) => {
      queryClient.setQueryData(cashFlowKeys.mealVoucher(id_user_wallet), saved);
    },
  });

  return {
    isUpdating: mutation.isPending,
    saveMealVoucher: async (id_user_wallet, changes) => {
      await mutation.mutateAsync({ id_user_wallet, ...changes });
    },
  };
}

// Re-export types
export type {
  MealVoucherRecord,
  MealVoucherChanges,
  UseMealVoucherResult,
  UseMealVoucherUpdateResult,
} from "./types";

// Internal exports
export { useMealVoucher, useMealVoucherUpdate };
