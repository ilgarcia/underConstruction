"use client";

import { Lock } from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  ASSIGNABLE_ROLES,
  ROLE_DESCRIPTIONS,
  ROLE_LABELS,
  isAssignableRole,
} from "@/helpers/access";
import { cn } from "@/lib/utils";
import { RoleSelectProps } from "./types";

/** Picks the access level of a person: Administrador or Membro (Proprietário is read-only). */
export function RoleSelect({ value, onChange, disabled, ariaLabel, className }: RoleSelectProps) {
  const isLocked = value === "owner";

  if (isLocked || disabled) {
    return (
      <div
        role="group"
        aria-label={ariaLabel}
        aria-disabled="true"
        className={cn(
          "flex h-8 w-full items-center justify-between border border-input bg-muted px-2.5",
          "text-xs text-muted-foreground",
          className,
        )}
      >
        <span>{ROLE_LABELS[value]}</span>
        <Lock className="size-3.5" aria-hidden="true" />
      </div>
    );
  }

  return (
    <Select
      value={value}
      onValueChange={(next) => {
        if (isAssignableRole(next)) onChange(next);
      }}
    >
      <SelectTrigger
        aria-label={ariaLabel}
        className={cn("w-full rounded-none bg-card text-xs", className)}
      >
        <SelectValue>{ROLE_LABELS[value]}</SelectValue>
      </SelectTrigger>
      <SelectContent className="rounded-none">
        {ASSIGNABLE_ROLES.map((role) => (
          <SelectItem key={role} value={role} className="rounded-none py-2">
            <span className="flex flex-col items-start">
              <span className="text-sm font-medium">{ROLE_LABELS[role]}</span>
              <span className="text-xs text-muted-foreground">{ROLE_DESCRIPTIONS[role]}</span>
            </span>
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
