"use client";

import { Send, User, UserX } from "lucide-react";
import { toast } from "sonner";
import { ActionButton } from "@/components/custom";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useGroupMemberRemove, useGroupMemberResend, type GroupMemberRecord } from "@/hooks";
import { MEMBER_STATUS_LABELS, PERMISSION_LABELS } from "@/helpers/groups";
import { cn } from "@/lib/utils";
import { MemberListProps } from "./types";

const HEAD_CLASS = "text-[11px] font-semibold uppercase tracking-wider text-muted-foreground";
const SELF_BADGE_CLASS =
  "ml-1.5 border border-border px-1.5 py-px text-[10px] font-semibold uppercase " +
  "tracking-wider text-muted-foreground";
const OUTLINE_CLASS = "h-8 w-auto border-border bg-card shadow-none";

function errorMessage(err: unknown, fallback: string): string {
  return err instanceof Error && err.message ? err.message : fallback;
}

/** Two letters for the avatar, from the Google name. */
function initials(name: string | null): string | null {
  if (!name) return null;
  const parts = name.trim().split(/\s+/);
  const letters =
    parts.length > 1 ? parts[0][0] + parts[parts.length - 1][0] : parts[0].slice(0, 2);
  return letters.toUpperCase();
}

/** Table of the people of a group, with resend and remove actions. */
export function MemberList({ members, canEdit }: MemberListProps) {
  const { resendInvite, pendingId: resendingId } = useGroupMemberResend();
  const { removeMember, pendingId: removingId } = useGroupMemberRemove();

  const resend = async (member: GroupMemberRecord) => {
    try {
      await resendInvite(member);
      toast.success(`Novo convite enviado para ${member.ds_email}.`);
    } catch (err) {
      toast.error(errorMessage(err, "Falha ao reenviar o convite."));
    }
  };

  const remove = async (member: GroupMemberRecord) => {
    try {
      await removeMember(member);
      toast.success(`${member.ds_name ?? member.ds_email} saiu do grupo.`);
    } catch (err) {
      toast.error(errorMessage(err, "Falha ao remover a pessoa."));
    }
  };

  return (
    <div className="overflow-x-auto">
      <Table className="min-w-[620px]">
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            <TableHead className={HEAD_CLASS}>Pessoa</TableHead>
            <TableHead className={cn("w-36", HEAD_CLASS)}>Permissão</TableHead>
            <TableHead className={cn("w-44", HEAD_CLASS)}>Situação</TableHead>
            <TableHead className={cn("w-56 text-right", HEAD_CLASS)}>Ações</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {members.map((member) => {
            const isPending = member.ds_status === "pending";
            const isBusy =
              resendingId === member.id_group_member || removingId === member.id_group_member;
            const canRemove = canEdit && !member.is_creator && !member.is_self;
            const avatar = initials(member.ds_name);

            return (
              <TableRow key={member.id_group_member}>
                <TableCell className="py-3.5">
                  <div className="flex items-center gap-3">
                    <div
                      aria-hidden="true"
                      className={cn(
                        "flex size-8 shrink-0 items-center justify-center rounded-full bg-muted",
                        "text-xs font-semibold text-muted-foreground",
                      )}
                    >
                      {avatar ?? <User className="size-4" />}
                    </div>
                    <div className="flex min-w-0 flex-col">
                      <span className="text-[13px] font-medium">
                        {member.ds_name ?? member.ds_email}
                        {member.is_self && (
                          <span className={SELF_BADGE_CLASS}>
                            Você
                          </span>
                        )}
                      </span>
                      <span className="text-xs text-muted-foreground">
                        {member.ds_name ? member.ds_email : ""}
                        {member.is_creator ? `${member.ds_name ? " · " : ""}Criou o grupo` : ""}
                      </span>
                    </div>
                  </div>
                </TableCell>
                <TableCell className="text-xs">{PERMISSION_LABELS[member.ds_permission]}</TableCell>
                <TableCell>
                  <span
                    className={cn(
                      "inline-flex items-center gap-1.5 text-xs font-semibold",
                      isPending && "text-muted-foreground",
                    )}
                  >
                    <span
                      aria-hidden="true"
                      className={cn("size-2", isPending ? "border border-primary" : "bg-primary")}
                    />
                    {MEMBER_STATUS_LABELS[member.ds_status]}
                  </span>
                </TableCell>
                <TableCell className="text-right">
                  <div className="flex justify-end gap-2">
                    {isPending && (
                      <ActionButton
                        variant="outline"
                        label="Reenviar"
                        icon={<Send className="size-4" />}
                        loading={resendingId === member.id_group_member}
                        disabled={isBusy}
                        onClick={() => void resend(member)}
                        className={cn(OUTLINE_CLASS, "text-foreground")}
                      />
                    )}
                    {canRemove && (
                      <ActionButton
                        variant="outline"
                        label={isPending ? "Cancelar" : "Remover"}
                        icon={<UserX className="size-4" />}
                        loading={removingId === member.id_group_member}
                        disabled={isBusy}
                        onClick={() => void remove(member)}
                        className={cn(OUTLINE_CLASS, "text-destructive")}
                      />
                    )}
                  </div>
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </div>
  );
}
