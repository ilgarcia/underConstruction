"use client";

import { Paper } from "@/components/custom";
import { useAccessList } from "@/hooks";
import { AddAccess } from "./add-access";
import { AccessList } from "./access-list";

/** Administration of who can enter the system and with which level. */
export function AccessForm() {
  const { items, isLoading, error } = useAccessList();
  const activeCount = items.filter((item) => item.ds_invite_status === "accepted").length;

  return (
    <div className="flex flex-col gap-6">
      <Paper
        title="Liberar acesso"
        subtitle="A pessoa recebe um e-mail para confirmar a conta. Depois, entra com a conta Google deste e-mail."
      >
        <AddAccess />
      </Paper>

      <Paper
        title="Pessoas com acesso"
        subtitle={isLoading ? undefined : `${activeCount} com acesso, ${items.length} na lista`}
      >
        <AccessList items={items} isLoading={isLoading} error={error} />
      </Paper>
    </div>
  );
}
