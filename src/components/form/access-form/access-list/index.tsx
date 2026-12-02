"use client";

import { useState } from "react";
import { RotateCcw, Send, Trash2, User, UserX } from "lucide-react";
import { toast } from "sonner";
import { ActionButton, RoleSelect } from "@/components/custom";
import { Spinner } from "@/components/ui/spinner";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  useAccessDelete,
  useAccessResendInvite,
  useAccessUpdate,
  type AccessRecord,
} from "@/hooks";
import { ROLE_LABELS, STATUS_LABELS, type AssignableRole } from "@/helpers/access";
import { cn } from "@/lib/utils";
import { RemoveAccess } from "../remove-access";
import { AccessListProps } from "./types";

const HEAD_CLASS = "text-[11px] font-semibold uppercase tracking-wider text-muted-foreground";

function errorMessage(err: unknown, fallback: string): string {
  return err instanceof Error && err.message ? err.message : fallback;
}

/** Two letters for the avatar, from the Google name (none before the first login). */
function initials(name: string | null): string | null {
  if (!name) return null;
  const parts = name.trim().split(/\s+/);
  const letters = parts.length > 1 ? parts[0][0] + parts[parts.length - 1][0] : parts[0].slice(0, 2);
  return letters.toUpperCase();
}

function lockedReason(item: AccessRecord): string {
  if (item.ds_role === "owner") return "Proprietário só muda pelo banco de dados";
  return "Você não pode alterar o seu acesso";
}

/** Table of every allowed e-mail, with its level and actions to remove or give back access. */
export function AccessList({ items, isLoading, error }: AccessListProps) {
  const { updateAccess, pendingId: updatingId } = useAccessUpdate();
  const { deleteAccess, pendingId: deletingId } = useAccessDelete();
  const { resendInvite, pendingId: resendingId } = useAccessResendInvite();
  const [toRemove, setToRemove] = useState<AccessRecord | null>(null);

  const changeRole = async (item: AccessRecord, ds_role: AssignableRole) => {
    if (ds_role === item.ds_role) return;
    try {
      await updateAccess({ id_allowed_user: item.id_allowed_user, ds_role });
      toast.success(`${item.ds_email} agora é ${ROLE_LABELS[ds_role]}.`);
    } catch (err) {
      toast.error(errorMessage(err, "Falha ao alterar o nível."));
    }
  };

  const changeStatus = async (item: AccessRecord, ds_invite_status: "accepted" | "revoked") => {
    try {
      await updateAccess({ id_allowed_user: item.id_allowed_user, ds_invite_status });
      toast.success(
        ds_invite_status === "revoked"
          ? `${item.ds_email} não consegue mais entrar.`
          : `${item.ds_email} voltou a ter acesso.`,
      );
    } catch (err) {
      toast.error(errorMessage(err, "Falha ao alterar o acesso."));
    }
  };

  const resend = async (item: AccessRecord) => {
    try {
      await resendInvite(item.id_allowed_user);
      toast.success(`Novo e-mail de confirmação enviado para ${item.ds_email}.`);
    } catch (err) {
      toast.error(errorMessage(err, "Falha ao reenviar o e-mail."));
    }
  };

  const remove = async (item: AccessRecord) => {
    try {
      await deleteAccess(item.id_allowed_user);
      toast.success(`${item.ds_email} saiu da lista.`);
    } catch (err) {
      toast.error(errorMessage(err, "Falha ao excluir o e-mail."));
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center gap-2 py-6 text-xs text-muted-foreground">
        <Spinner /> Carregando acessos...
      </div>
    );
  }

  if (error) {
    return <p className="py-6 text-xs text-destructive">{error}</p>;
  }

  if (items.length === 0) {
    return <p className="py-6 text-xs text-muted-foreground">Nenhum e-mail liberado ainda.</p>;
  }

  return (
    <>
      <Table className="min-w-[720px]">
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            <TableHead className={HEAD_CLASS}>Pessoa</TableHead>
            <TableHead className={cn("w-48", HEAD_CLASS)}>Nível</TableHead>
            <TableHead className={cn("w-36", HEAD_CLASS)}>Situação</TableHead>
            <TableHead className={cn("w-56 text-right", HEAD_CLASS)}>Ações</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {items.map((item) => {
            const isRevoked = item.ds_invite_status !== "accepted";
            const isPending = item.ds_invite_status === "pending";
            const isBusy =
              updatingId === item.id_allowed_user ||
              deletingId === item.id_allowed_user ||
              resendingId === item.id_allowed_user;
            const avatar = initials(item.ds_name);

            return (
              <TableRow key={item.id_allowed_user}>
                <TableCell className="py-3.5">
                  <div className="flex items-center gap-3">
                    <div
                      aria-hidden="true"
                      className="flex size-8 shrink-0 items-center justify-center rounded-full bg-muted text-xs font-semibold text-muted-foreground"
                    >
                      {avatar ?? <User className="size-4" />}
                    </div>
                    <div className="flex min-w-0 flex-col">
                      <span
                        className={cn(
                          "text-[13px] font-medium",
                          isRevoked ? "text-muted-foreground" : "text-foreground",
                        )}
                      >
                        {item.ds_name ?? item.ds_email}
                        {item.is_self && (
                          <span className="ml-1.5 border border-border px-1.5 py-px text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                            Você
                          </span>
                        )}
                      </span>
                      <span className="text-xs text-muted-foreground">
                        {item.ds_name
                          ? item.ds_email
                          : "Ainda não entrou. O nome aparece no primeiro login."}
                      </span>
                    </div>
                  </div>
                </TableCell>
                <TableCell>
                  <RoleSelect
                    value={item.ds_role}
                    onChange={(role) => changeRole(item, role)}
                    disabled={item.is_locked || isRevoked || isBusy}
                    ariaLabel={`Nível de ${item.ds_email}`}
                  />
                </TableCell>
                <TableCell>
                  <span
                    className={cn(
                      "inline-flex items-center gap-1.5 text-xs font-semibold",
                      isRevoked && "text-muted-foreground",
                    )}
                  >
                    <span
                      aria-hidden="true"
                      className={cn(
                        "size-2",
                        isPending && "border border-primary",
                        isRevoked && !isPending && "border border-muted-foreground",
                        !isRevoked && "bg-primary",
                      )}
                    />
                    {STATUS_LABELS[item.ds_invite_status]}
                  </span>
                </TableCell>
                <TableCell className="text-right">
                  {item.is_locked ? (
                    <span className="text-xs text-muted-foreground">{lockedReason(item)}</span>
                  ) : isRevoked ? (
                    <div className="flex justify-end gap-2">
                      {isPending ? (
                        <ActionButton
                          variant="outline"
                          label="Reenviar e-mail"
                          icon={<Send className="size-4" />}
                          loading={resendingId === item.id_allowed_user}
                          disabled={isBusy}
                          onClick={() => resend(item)}
                          className="h-8 w-auto border-border bg-card text-foreground shadow-none"
                        />
                      ) : (
                        <ActionButton
                          variant="outline"
                          label="Reativar"
                          icon={<RotateCcw className="size-4" />}
                          loading={updatingId === item.id_allowed_user}
                          disabled={isBusy}
                          onClick={() => changeStatus(item, "accepted")}
                          className="h-8 w-auto border-border bg-card text-foreground shadow-none"
                        />
                      )}
                      <ActionButton
                        variant="outline"
                        icon={<Trash2 className="size-4" />}
                        aria-label={`Excluir ${item.ds_email} da lista`}
                        title="Excluir da lista"
                        loading={deletingId === item.id_allowed_user}
                        disabled={isBusy}
                        onClick={() => remove(item)}
                        className="size-8 border-border bg-card text-destructive shadow-none"
                      />
                    </div>
                  ) : (
                    <ActionButton
                      variant="outline"
                      label="Remover acesso"
                      icon={<UserX className="size-4" />}
                      disabled={isBusy}
                      onClick={() => setToRemove(item)}
                      className="ml-auto h-8 w-auto border-border bg-card text-destructive shadow-none"
                    />
                  )}
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>

      <RemoveAccess
        item={toRemove}
        isRemoving={toRemove !== null && updatingId === toRemove.id_allowed_user}
        onCancel={() => setToRemove(null)}
        onConfirm={async (item) => {
          await changeStatus(item, "revoked");
          setToRemove(null);
        }}
      />
    </>
  );
}
