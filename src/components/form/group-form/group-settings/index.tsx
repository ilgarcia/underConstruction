"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { LogOut, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { ActionButton } from "@/components/custom";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useGroupDelete, useGroupMemberRemove, useGroupUpdate } from "@/hooks";
import { groupNameSchema } from "@/helpers/groups";
import { GroupSettingsProps } from "./types";

const DELETE_TEXT = "Todas as pessoas saem do grupo e os convites pendentes deixam de valer.";
const LEAVE_TEXT =
  "Você deixa de ver o grupo. Para voltar, alguém do grupo precisa convidar você.";

function errorMessage(err: unknown, fallback: string): string {
  return err instanceof Error && err.message ? err.message : fallback;
}

/** Renames the group, and lets the viewer leave it (or delete it, if they created it). */
export function GroupSettings({ group, canEdit }: GroupSettingsProps) {
  const router = useRouter();
  const { updateGroup, isUpdating } = useGroupUpdate();
  const { deleteGroup, isDeleting } = useGroupDelete();
  const { removeMember, pendingId: leavingId } = useGroupMemberRemove();
  const [name, setName] = useState(group.ds_name);
  const [confirming, setConfirming] = useState(false);

  const self = group.members.find((member) => member.is_self);
  const isLeaving = self !== undefined && leavingId === self.id_group_member;

  const rename = async () => {
    const parsed = groupNameSchema.safeParse(name);
    if (!parsed.success) {
      toast.error(parsed.error.issues[0]?.message ?? "Nome inválido.");
      return;
    }
    try {
      await updateGroup(group.id_group, { ds_name: parsed.data });
      toast.success("Nome do grupo salvo.");
      router.refresh();
    } catch (err) {
      toast.error(errorMessage(err, "Falha ao salvar o nome."));
    }
  };

  const leaveOrDelete = async () => {
    try {
      if (group.is_creator) {
        await deleteGroup(group.id_group);
        toast.success(`Grupo ${group.ds_name} excluído.`);
      } else if (self) {
        await removeMember(self);
        toast.success(`Você saiu do grupo ${group.ds_name}.`);
      }
      setConfirming(false);
      router.push("/groups");
    } catch (err) {
      toast.error(errorMessage(err, "Não foi possível concluir."));
    }
  };

  return (
    <div className="flex flex-col gap-5">
      {canEdit && (
        <form
          noValidate
          onSubmit={(event) => {
            event.preventDefault();
            void rename();
          }}
          className="flex flex-col gap-2"
        >
          <Label
            htmlFor="group-name"
            className="text-xs font-semibold uppercase tracking-wider text-muted-foreground"
          >
            Nome do grupo
          </Label>
          <div className="flex gap-2">
            <Input
              id="group-name"
              value={name}
              maxLength={60}
              onChange={(event) => setName(event.target.value)}
              className="min-w-0 flex-1 rounded-none"
            />
            <ActionButton
              type="submit"
              variant="outline"
              label="Salvar"
              loading={isUpdating}
              disabled={name.trim() === group.ds_name}
              className="h-8 w-auto border-border bg-card text-foreground shadow-none"
            />
          </div>
        </form>
      )}

      <ActionButton
        variant="outline"
        label={group.is_creator ? "Excluir grupo" : "Sair do grupo"}
        icon={group.is_creator ? <Trash2 className="size-4" /> : <LogOut className="size-4" />}
        onClick={() => setConfirming(true)}
        className="h-8 w-auto self-start border-border bg-card text-destructive shadow-none"
      />

      <Dialog open={confirming} onOpenChange={setConfirming}>
        <DialogContent className="rounded-none p-6 sm:max-w-md">
          <DialogHeader className="gap-1.5">
            <DialogTitle className="text-lg font-semibold">
              {group.is_creator ? `Excluir o grupo ${group.ds_name}?` : `Sair de ${group.ds_name}?`}
            </DialogTitle>
            <DialogDescription className="text-xs leading-relaxed text-muted-foreground">
              {group.is_creator ? DELETE_TEXT : LEAVE_TEXT}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2">
            <ActionButton
              variant="outline"
              label="Cancelar"
              onClick={() => setConfirming(false)}
              className="w-auto border-border bg-card text-foreground"
            />
            <ActionButton
              label={group.is_creator ? "Excluir grupo" : "Sair do grupo"}
              loading={isDeleting || isLeaving}
              onClick={() => void leaveOrDelete()}
              className="w-auto bg-destructive/10 font-semibold text-destructive shadow-none"
            />
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
