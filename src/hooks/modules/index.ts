import { useCallback } from "react";
import { useQuery } from "@tanstack/react-query";
import { requestJson } from "@/lib/api-client";
import { moduleKeys } from "@/lib/query-keys";
import { useCashFlowMutation } from "@/hooks/cash-flow";
import type { ModuleKey } from "@/helpers/modules";
import type {
  WalletModuleRecord,
  UseWalletModulesResult,
  UseWalletModuleToggleResult,
} from "./types";

const ENDPOINT = "/api/modules/wallet-module";

/** Which optional modules the wallet turned on. Everything reads as off while loading. */
function useWalletModules(idUserWallet: string | undefined): UseWalletModulesResult {
  const query = useQuery({
    queryKey: moduleKeys.list(idUserWallet ?? ""),
    queryFn: () =>
      requestJson<WalletModuleRecord[]>(
        `${ENDPOINT}?wallet_id=${idUserWallet}`,
        "Failed to load modules",
      ),
    enabled: Boolean(idUserWallet),
  });

  const rows = query.data;
  const isEnabled = useCallback(
    (key: ModuleKey) => rows?.some((row) => row.ds_module === key && row.fl_enabled) ?? false,
    [rows],
  );

  return {
    isEnabled,
    isLoading: query.isLoading,
    error: query.error?.message ?? null,
  };
}

/** Turns a module on or off and writes the saved row straight into the cache. */
function useWalletModuleToggle(): UseWalletModuleToggleResult {
  const mutation = useCashFlowMutation<
    { id_user_wallet: string; ds_module: ModuleKey; fl_enabled: boolean },
    WalletModuleRecord
  >({
    url: ENDPOINT,
    method: "PUT",
    errorMessage: "Failed to save module",
    onSuccess: (saved, { id_user_wallet }, queryClient) => {
      queryClient.setQueryData<WalletModuleRecord[]>(
        moduleKeys.list(id_user_wallet),
        (rows = []) => [...rows.filter((row) => row.ds_module !== saved.ds_module), saved],
      );
    },
  });

  return {
    pendingModule: mutation.isPending ? (mutation.variables?.ds_module ?? null) : null,
    setEnabled: async (id_user_wallet, ds_module, fl_enabled) => {
      await mutation.mutateAsync({ id_user_wallet, ds_module, fl_enabled });
    },
  };
}

// Re-export types
export type {
  WalletModuleRecord,
  UseWalletModulesResult,
  UseWalletModuleToggleResult,
} from "./types";

// Internal exports
export { useWalletModules, useWalletModuleToggle };
