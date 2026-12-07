"use client";

import { useState } from "react";
import { Mail, Plus } from "lucide-react";
import { ActionButton, Paper } from "@/components/custom";
import { useGroupList } from "@/hooks";
import { GroupList } from "./group-list";
import { NewGroup } from "./new-group";

/** The /groups page: invites waiting for the user, their groups and "Novo grupo". */
export function GroupsForm() {
  const { groups, invites, isLoading, error } = useGroupList();
  const [isCreating, setIsCreating] = useState(false);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex justify-end">
        <ActionButton
          label="Novo grupo"
          icon={<Plus className="size-4" />}
          onClick={() => setIsCreating(true)}
          className="h-9 w-auto bg-primary font-semibold text-primary-foreground"
        />
      </div>

      {invites.map((invite) => (
        <div
          key={invite.id_group_member}
          role="status"
          className="flex items-start gap-3 bg-secondary px-4 py-3 text-secondary-foreground"
        >
          <Mail className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          <p className="text-xs leading-relaxed">
            {invite.invited_by ?? "Alguém"} convidou você para o grupo{" "}
            <b>{invite.ds_group_name}</b>. Confirme pelo link que chegou no seu e-mail.
          </p>
        </div>
      ))}

      <Paper
        title="Seus grupos"
        subtitle="Você pode estar em vários grupos, cada um com pessoas diferentes."
      >
        <GroupList groups={groups} isLoading={isLoading} error={error} />
      </Paper>

      <NewGroup open={isCreating} onOpenChange={setIsCreating} />
    </div>
  );
}
