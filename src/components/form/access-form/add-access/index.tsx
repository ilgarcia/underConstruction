"use client";

import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Info, Mail, UserPlus } from "lucide-react";
import { toast } from "sonner";
import { ActionButton, ActionInput, RoleSelect } from "@/components/custom";
import { Label } from "@/components/ui/label";
import { useAccessCreate } from "@/hooks";
import {
  accessCreateSchema,
  ROLE_LABELS,
  type AccessCreateData,
  type AccessCreateInput,
} from "@/helpers/access";
import { AddAccessProps } from "./types";

/** Form that gives an e-mail access to the system with a level. */
export function AddAccess({ onAdded }: AddAccessProps) {
  const { createAccess, isCreating } = useAccessCreate();

  const form = useForm<AccessCreateInput, unknown, AccessCreateData>({
    resolver: zodResolver(accessCreateSchema),
    defaultValues: { ds_email: "", ds_role: "user" },
  });

  const onSubmit = async (data: AccessCreateData) => {
    try {
      const created = await createAccess(data);
      const role = ROLE_LABELS[created.ds_role];
      if (created.email_sent) {
        toast.success("Convite enviado", {
          description: `${created.ds_email} recebeu um e-mail para confirmar a conta como ${role}.`,
        });
      } else {
        toast.warning("Acesso criado, mas o e-mail não foi enviado", {
          description: `${created.email_error ?? "Tente reenviar pela lista."} Use "Reenviar e-mail" na lista.`,
        });
      }
      form.reset({ ds_email: "", ds_role: data.ds_role });
      onAdded?.(created.ds_email);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Falha ao liberar o acesso.";
      form.setError("ds_email", { message });
    }
  };

  const emailError = form.formState.errors.ds_email?.message;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-1.5">
        <form
          onSubmit={form.handleSubmit(onSubmit)}
          noValidate
          className="flex flex-wrap items-end gap-4"
        >
          <div className="flex min-w-0 flex-[3_1_280px] flex-col gap-2">
            <Label
              htmlFor="add-access-email"
              className="text-xs font-semibold uppercase tracking-wider text-muted-foreground"
            >
              E-mail da conta Google
            </Label>
            <Controller
              control={form.control}
              name="ds_email"
              render={({ field }) => (
                <ActionInput
                  id="add-access-email"
                  type="email"
                  autoComplete="off"
                  placeholder="nome@gmail.com"
                  prefix={<Mail className="size-4" aria-hidden="true" />}
                  aria-invalid={Boolean(emailError)}
                  aria-describedby={emailError ? "add-access-email-error" : undefined}
                  {...field}
                />
              )}
            />
          </div>

          <div className="flex flex-[1_1_180px] flex-col gap-2">
            <Label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Nível
            </Label>
            <Controller
              control={form.control}
              name="ds_role"
              render={({ field }) => (
                <RoleSelect
                  value={field.value}
                  onChange={field.onChange}
                  ariaLabel="Nível"
                  className="h-9 data-[size=default]:h-9"
                />
              )}
            />
          </div>

          <ActionButton
            type="submit"
            label="Enviar convite"
            icon={<UserPlus className="size-4" />}
            loading={isCreating}
            className="h-9 flex-[1_1_160px] bg-primary font-semibold text-primary-foreground"
          />
        </form>

        {emailError && (
          <p
            id="add-access-email-error"
            className="flex items-center gap-1.5 text-xs text-destructive"
          >
            <Info className="size-3.5" aria-hidden="true" />
            {emailError}
          </p>
        )}
      </div>

      <div className="flex items-start gap-2.5 bg-secondary px-3.5 py-3 text-secondary-foreground">
        <Info className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
        <p className="text-xs leading-relaxed">
          <b>Cada pessoa tem os próprios dados.</b> Liberar o acesso não compartilha suas
          finanças: a pessoa começa com uma carteira vazia, só dela. Administradores também não
          veem os dados dos outros.
        </p>
      </div>
    </div>
  );
}
