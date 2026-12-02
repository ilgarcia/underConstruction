"use client";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ActionButton } from "@/components/custom";
import { RemoveAccessProps } from "./types";

/** Confirmation before removing someone's access. */
export function RemoveAccess({ item, isRemoving, onConfirm, onCancel }: RemoveAccessProps) {
  return (
    <Dialog open={item !== null} onOpenChange={(open) => !open && onCancel()}>
      <DialogContent className="rounded-none p-6 sm:max-w-md">
        <DialogHeader className="gap-1.5">
          <DialogTitle className="text-lg font-semibold">
            Remover o acesso de {item?.ds_name ?? item?.ds_email}?
          </DialogTitle>
          <DialogDescription className="text-xs leading-relaxed text-muted-foreground">
            A pessoa não consegue mais entrar a partir de agora. Os dados dela ficam guardados
            e voltam se você reativar o acesso.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter className="gap-2">
          <ActionButton
            variant="outline"
            label="Cancelar"
            onClick={onCancel}
            className="w-auto border-border bg-card text-foreground"
          />
          <ActionButton
            label="Remover acesso"
            loading={isRemoving}
            onClick={() => item && onConfirm(item)}
            className="w-auto bg-destructive/10 font-semibold text-destructive shadow-none"
          />
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
