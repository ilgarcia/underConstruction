"use client";

import { useActionState } from "react";
import { Info, MailCheck } from "lucide-react";
import { ActionButton } from "@/components/custom";
import { confirmAccount, type ConfirmAccountState } from "@/actions/access";
import { ConfirmAccountFormProps } from "./types";

const INITIAL_STATE: ConfirmAccountState = { error: null };

/**
 * Button that confirms the account. It is a form (POST) and not a plain link on purpose:
 * mail scanners open links, but they do not submit forms.
 */
export function ConfirmAccountForm({ token, email }: ConfirmAccountFormProps) {
  const [state, formAction, isPending] = useActionState(confirmAccount, INITIAL_STATE);

  return (
    <form action={formAction} className="flex w-full flex-col gap-4">
      <input type="hidden" name="token" value={token} />
      <p className="text-center text-sm text-muted-foreground">
        Confirme o e-mail <b className="text-foreground">{email}</b> para ativar a sua conta.
      </p>
      <ActionButton
        type="submit"
        label="Confirmar minha conta"
        icon={<MailCheck className="size-4" />}
        loading={isPending}
        className="h-12 bg-primary font-semibold text-primary-foreground"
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
