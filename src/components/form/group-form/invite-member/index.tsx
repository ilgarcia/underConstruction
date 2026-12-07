"use client";

import { useState } from "react";
import { Info, UserPlus } from "lucide-react";
import { toast } from "sonner";
import { ActionButton, PermissionSelect } from "@/components/custom";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useGroupMemberInvite } from "@/hooks";
import { groupEmailSchema, type GroupPermission } from "@/helpers/groups";
import { InviteMemberProps } from "./types";

/** E-mail and permission of a new person for the group. */
export function InviteMember({ idGroup }: InviteMemberProps) {
  const { inviteMember, isInviting } = useGroupMemberInvite();
  const [email, setEmail] = useState("");
  const [permission, setPermission] = useState<GroupPermission>("view");
  const [error, setError] = useState<string | null>(null);

  const submit = async () => {
    const parsed = groupEmailSchema.safeParse(email);
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "E-mail inválido.");
      return;
    }
    try {
      const result = await inviteMember(idGroup, {
        ds_email: parsed.data,
        ds_permission: permission,
      });
      if (result.email_sent) {
        toast.success("Convite enviado", {
          description: `${result.ds_email} recebeu um e-mail para entrar no grupo.`,
        });
      } else {
        toast.warning("Convite salvo, mas o e-mail não foi enviado", {
          description: `${result.email_error ?? ""} Use "Reenviar" na lista.`.trim(),
        });
      }
      setEmail("");
      setError(null);
    } catch (err) {
      setError(err instanceof Error && err.message ? err.message : "Falha ao convidar.");
    }
  };

  return (
    <div className="flex flex-col gap-1.5">
      <form
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          void submit();
        }}
        className="flex flex-wrap items-end gap-3"
      >
        <div className="flex min-w-0 flex-[3_1_240px] flex-col gap-2">
          <Label
            htmlFor="invite-member-email"
            className="text-xs font-semibold uppercase tracking-wider text-muted-foreground"
          >
            E-mail
          </Label>
          <Input
            id="invite-member-email"
            type="email"
            autoComplete="off"
            placeholder="nome@gmail.com"
            value={email}
            aria-invalid={Boolean(error)}
            aria-describedby={error ? "invite-member-error" : undefined}
            onChange={(event) => {
              setEmail(event.target.value);
              setError(null);
            }}
            className="rounded-none"
          />
        </div>
        <div className="flex flex-[1_1_150px] flex-col gap-2">
          <Label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Permissão
          </Label>
          <PermissionSelect
            value={permission}
            onChange={setPermission}
            ariaLabel="Permissão do convite"
          />
        </div>
        <ActionButton
          type="submit"
          label="Convidar"
          icon={<UserPlus className="size-4" />}
          loading={isInviting}
          className="h-8 flex-[1_1_120px] bg-primary font-semibold text-primary-foreground"
        />
      </form>
      {error && (
        <p
          id="invite-member-error"
          role="alert"
          className="flex items-center gap-1.5 text-xs text-destructive"
        >
          <Info className="size-3.5 shrink-0" aria-hidden="true" />
          {error}
        </p>
      )}
    </div>
  );
}
