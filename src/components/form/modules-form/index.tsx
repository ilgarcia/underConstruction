"use client";

import { toast } from "sonner";
import { Paper } from "@/components/custom";
import { useWalletInit, useWalletModules, useWalletModuleToggle } from "@/hooks";
import { MODULES, type ModuleKey } from "@/helpers/modules";
import { ModuleItem } from "./module-item";

/** The optional modules, each with a switch. Their data is filled in where they show up. */
export function ModulesForm() {
  const { wallet } = useWalletInit();
  const walletId = wallet?.id_user_wallet;
  const { isEnabled, isLoading, error } = useWalletModules(walletId);
  const { pendingModule, setEnabled } = useWalletModuleToggle();

  const toggle = async (key: ModuleKey, enabled: boolean) => {
    if (!walletId) return;
    try {
      await setEnabled(walletId, key, enabled);
      const title = MODULES.find((module) => module.key === key)?.title ?? "Módulo";
      toast.success(enabled ? `${title} ligado.` : `${title} desligado. Os dados ficam guardados.`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Não foi possível salvar o módulo.");
    }
  };

  return (
    <Paper title="Módulos" subtitle="Ligue só o que você usa. Desligar esconde, sem apagar nada.">
      {error && <p className="mb-4 text-sm text-destructive">{error}</p>}
      <ul className="flex flex-col gap-3">
        {MODULES.map((module) => (
          <ModuleItem
            key={module.key}
            module={module}
            enabled={isEnabled(module.key)}
            disabled={!walletId || isLoading || pendingModule === module.key}
            onToggle={(enabled) => toggle(module.key, enabled)}
          />
        ))}
      </ul>
    </Paper>
  );
}
