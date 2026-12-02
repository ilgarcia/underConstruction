import type { ModuleKey } from "@/helpers/modules";

/** A module the wallet already turned on or off. No row means off. */
interface WalletModuleRecord {
  id_wallet_module: string;
  id_user_wallet: string;
  ds_module: ModuleKey;
  fl_enabled: boolean;
  dt_created: string;
  dt_updated: string;
}

interface UseWalletModulesResult {
  isEnabled: (key: ModuleKey) => boolean;
  isLoading: boolean;
  error: string | null;
}

interface UseWalletModuleToggleResult {
  /** The module being saved right now, if any. */
  pendingModule: ModuleKey | null;
  setEnabled: (idUserWallet: string, key: ModuleKey, enabled: boolean) => Promise<void>;
}

export type { WalletModuleRecord, UseWalletModulesResult, UseWalletModuleToggleResult };
