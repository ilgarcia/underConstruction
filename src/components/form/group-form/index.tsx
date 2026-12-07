"use client";

import { Paper } from "@/components/custom";
import { Spinner } from "@/components/ui/spinner";
import { useGroupDetail } from "@/hooks";
import { GroupModules } from "./group-modules";
import { GroupSettings } from "./group-settings";
import { InviteMember } from "./invite-member";
import { MemberList } from "./member-list";
import { GroupFormProps } from "./types";

const INVITE_SUBTITLE =
  "Só quem já tem conta no Peach Organizer. A pessoa entra quando confirmar o e-mail.";

/** The screen of one group: its people, invites, modules and settings. */
export function GroupForm({ idGroup }: GroupFormProps) {
  const { group, isLoading, error } = useGroupDetail(idGroup);

  if (isLoading) {
    return (
      <div className="flex items-center gap-2 py-6 text-xs text-muted-foreground">
        <Spinner /> Carregando grupo...
      </div>
    );
  }

  if (error || !group) {
    return <p className="py-6 text-xs text-destructive">{error ?? "Grupo não encontrado."}</p>;
  }

  // "Pode editar" changes the values and also runs the group (never the creator's place)
  const canEdit = group.ds_permission === "edit";
  const activeCount = group.members.filter((member) => member.ds_status === "accepted").length;

  return (
    <div className="flex flex-wrap items-start gap-6">
      <div className="flex min-w-0 flex-[999_1_560px] flex-col gap-6">
        <Paper title="Convidar pessoa" subtitle={INVITE_SUBTITLE}>
          <InviteMember idGroup={group.id_group} />
        </Paper>

        <Paper
          title="Pessoas"
          subtitle={`${activeCount} no grupo, ${group.members.length - activeCount} aguardando`}
        >
          <MemberList members={group.members} canEdit={canEdit} />
        </Paper>
      </div>

      <div className="flex min-w-0 flex-[1_1_300px] flex-col gap-6">
        <Paper title="Módulos do grupo" subtitle="O que as pessoas do grupo podem abrir.">
          <GroupModules group={group} canEdit={canEdit} />
        </Paper>

        <Paper title="Grupo">
          <GroupSettings group={group} canEdit={canEdit} />
        </Paper>
      </div>
    </div>
  );
}
