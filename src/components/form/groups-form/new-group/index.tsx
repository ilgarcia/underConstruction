"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Info, UserPlus, X } from "lucide-react";
import { toast } from "sonner";
import { ActionButton, ModuleChips, PermissionSelect } from "@/components/custom";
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
import { useGroupCreate, useGroupEmailCheck } from "@/hooks";
import {
  GROUP_MODULE_KEYS,
  PERMISSION_LABELS,
  groupEmailSchema,
  groupNameSchema,
  type GroupInviteData,
  type GroupModuleKey,
  type GroupPermission,
} from "@/helpers/groups";
import { cn } from "@/lib/utils";
import { NewGroupProps } from "./types";

const LABEL_CLASS = "text-xs font-semibold uppercase tracking-wider text-muted-foreground";

function errorMessage(err: unknown, fallback: string): string {
  return err instanceof Error && err.message ? err.message : fallback;
}

/**
 * Dialog that creates a group: name, modules (all on by default) and invites.
 * Each e-mail is checked as it is added: only people with an account can join.
 */
export function NewGroup({ open, onOpenChange }: NewGroupProps) {
  const router = useRouter();
  const { createGroup, isCreating } = useGroupCreate();
  const { checkEmail, isChecking } = useGroupEmailCheck();

  const [name, setName] = useState("");
  const [nameError, setNameError] = useState<string | null>(null);
  const [modules, setModules] = useState<GroupModuleKey[]>([...GROUP_MODULE_KEYS]);
  const [email, setEmail] = useState("");
  const [permission, setPermission] = useState<GroupPermission>("view");
  const [emailError, setEmailError] = useState<string | null>(null);
  const [invites, setInvites] = useState<GroupInviteData[]>([]);

  const reset = () => {
    setName("");
    setNameError(null);
    setModules([...GROUP_MODULE_KEYS]);
    setEmail("");
    setPermission("view");
    setEmailError(null);
    setInvites([]);
  };

  const close = (next: boolean) => {
    if (!next) reset();
    onOpenChange(next);
  };

  const addInvite = async () => {
    const parsed = groupEmailSchema.safeParse(email);
    if (!parsed.success) {
      setEmailError(parsed.error.issues[0]?.message ?? "E-mail inválido.");
      return;
    }
    if (invites.some((invite) => invite.ds_email === parsed.data)) {
      setEmailError("Esse e-mail já está na lista.");
      return;
    }
    try {
      const result = await checkEmail(parsed.data);
      if (!result.exists) {
        setEmailError("Não encontramos uma conta do Peach Organizer com esse e-mail.");
        return;
      }
      setInvites((list) => [...list, { ds_email: result.ds_email, ds_permission: permission }]);
      setEmail("");
      setEmailError(null);
    } catch (err) {
      setEmailError(errorMessage(err, "Falha ao verificar o e-mail."));
    }
  };

  const submit = async () => {
    const parsedName = groupNameSchema.safeParse(name);
    if (!parsedName.success) {
      setNameError(parsedName.error.issues[0]?.message ?? "Nome inválido.");
      return;
    }
    try {
      const { group, invites: outcomes } = await createGroup({
        ds_name: parsedName.data,
        ds_modules: modules,
        invites,
      });
      const failed = outcomes.filter((outcome) => !outcome.email_sent);
      if (failed.length > 0) {
        toast.warning("Grupo criado, mas alguns e-mails não foram enviados", {
          description: `Reenvie pela tela do grupo: ${failed.map((f) => f.ds_email).join(", ")}.`,
        });
      } else {
        toast.success(`Grupo ${group.ds_name} criado.`, {
          description: outcomes.length > 0 ? "Os convites foram enviados por e-mail." : undefined,
        });
      }
      close(false);
      router.push(`/groups/${group.id_group}`);
    } catch (err) {
      toast.error(errorMessage(err, "Falha ao criar o grupo."));
    }
  };

  return (
    <Dialog open={open} onOpenChange={close}>
      <DialogContent className="max-h-[90vh] overflow-y-auto rounded-none p-6 sm:max-w-lg">
        <DialogHeader className="gap-1.5">
          <DialogTitle className="text-lg font-semibold">Novo grupo</DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground">
            Dê um nome, escolha os módulos e convide quem vai usar o grupo com você.
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col gap-5">
          <div className="flex flex-col gap-2">
            <Label htmlFor="new-group-name" className={LABEL_CLASS}>
              Nome do grupo
            </Label>
            <Input
              id="new-group-name"
              value={name}
              maxLength={60}
              placeholder="Casa"
              aria-invalid={Boolean(nameError)}
              aria-describedby={nameError ? "new-group-name-error" : undefined}
              onChange={(event) => {
                setName(event.target.value);
                setNameError(null);
              }}
              className="rounded-none"
            />
            {nameError && (
              <p id="new-group-name-error" className="text-xs text-destructive">
                {nameError}
              </p>
            )}
          </div>

          <ModuleChips value={modules} onChange={setModules} />

          <div className="flex flex-col gap-2">
            <Label htmlFor="new-group-email" className={LABEL_CLASS}>
              Convidar por e-mail
            </Label>
            <form
              noValidate
              onSubmit={(event) => {
                event.preventDefault();
                void addInvite();
              }}
              className="flex flex-wrap gap-2"
            >
              <Input
                id="new-group-email"
                type="email"
                autoComplete="off"
                value={email}
                placeholder="nome@gmail.com"
                aria-invalid={Boolean(emailError)}
                aria-describedby={emailError ? "new-group-email-error" : undefined}
                onChange={(event) => {
                  setEmail(event.target.value);
                  setEmailError(null);
                }}
                className="min-w-0 flex-[3_1_200px] rounded-none"
              />
              <div className="flex-[1_1_130px]">
                <PermissionSelect
                  value={permission}
                  onChange={setPermission}
                  ariaLabel="Permissão do convite"
                />
              </div>
              <ActionButton
                type="submit"
                variant="outline"
                label="Convidar"
                icon={<UserPlus className="size-4" />}
                loading={isChecking}
                className="h-8 w-auto border-border bg-card text-foreground shadow-none"
              />
            </form>
            {emailError && (
              <p
                id="new-group-email-error"
                role="alert"
                className="flex items-center gap-1.5 text-xs text-destructive"
              >
                <Info className="size-3.5 shrink-0" aria-hidden="true" />
                {emailError}
              </p>
            )}
          </div>

          {invites.length > 0 && (
            <ul className="flex flex-col border border-border">
              {invites.map((invite) => (
                <li
                  key={invite.ds_email}
                  className={cn(
                    "flex items-center gap-3 border-b border-border px-3 py-2.5",
                    "last:border-b-0",
                  )}
                >
                  <span className="min-w-0 flex-1 truncate text-xs">{invite.ds_email}</span>
                  <span className="text-xs text-muted-foreground">
                    {PERMISSION_LABELS[invite.ds_permission]}
                  </span>
                  <button
                    type="button"
                    aria-label={`Tirar ${invite.ds_email} da lista`}
                    onClick={() =>
                      setInvites((list) =>
                        list.filter((item) => item.ds_email !== invite.ds_email),
                      )
                    }
                    className="text-muted-foreground hover:text-foreground"
                  >
                    <X className="size-4" />
                  </button>
                </li>
              ))}
            </ul>
          )}

          <p className="text-xs leading-relaxed text-muted-foreground">
            Cada pessoa recebe um e-mail e entra no grupo quando confirmar. Ela só vê os módulos
            marcados acima.
          </p>
        </div>

        <DialogFooter className="gap-2">
          <ActionButton
            variant="outline"
            label="Cancelar"
            onClick={() => close(false)}
            className="w-auto border-border bg-card text-foreground"
          />
          <ActionButton
            label="Criar grupo"
            loading={isCreating}
            onClick={() => void submit()}
            className="w-auto bg-primary font-semibold text-primary-foreground"
          />
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
