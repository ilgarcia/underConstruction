"use client";

import { useActionState } from "react";
import { Info, Users } from "lucide-react";
import { ActionButton } from "@/components/custom";
import { acceptGroupInvite, type AcceptGroupInviteState } from "@/actions/groups";
import { GroupInviteFormProps } from "./types";

const INITIAL_STATE: AcceptGroupInviteState = { error: null };

/**
 * Button that accepts a group invite. A form (POST) and not a plain link on purpose:
 * mail scanners open links, but they do not submit forms.
 */
export function GroupInviteForm({ token, groupName }: GroupInviteFormProps) {
  const [state, formAction, isPending] = useActionState(acceptGroupInvite, INITIAL_STATE);

  return (
    <form action={formAction} className="flex w-full flex-col gap-4">
      <input type="hidden" name="token" value={token} />
      <p className="text-sm text-muted-foreground">
        Você foi convidado para o grupo <b className="text-foreground">{groupName}</b>. Confirme
        para entrar.
      </p>
      <ActionButton
        type="submit"
        label="Entrar no grupo"
        icon={<Users className="size-4" />}
        loading={isPending}
        className="h-10 w-auto self-start bg-primary font-semibold text-primary-foreground"
      />
      {state.error && (
        <p role="alert" className="flex items-center gap-1.5 text-xs text-destructive">
          <Info className="size-3.5 shrink-0" aria-hidden="true" />
          {state.error}
        </p>
      )}
    </form>
  );
}
