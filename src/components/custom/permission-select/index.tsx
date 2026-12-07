"use client";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  GROUP_PERMISSIONS,
  PERMISSION_DESCRIPTIONS,
  PERMISSION_LABELS,
  isGroupPermission,
} from "@/helpers/groups";
import { cn } from "@/lib/utils";
import { PermissionSelectProps } from "./types";

/** Picks what a person can do in a group: "Pode editar" or "Só visualizar". */
export function PermissionSelect({
  value,
  onChange,
  disabled,
  ariaLabel,
  className,
}: PermissionSelectProps) {
  return (
    <Select
      value={value}
      disabled={disabled}
      onValueChange={(next) => {
        if (isGroupPermission(next)) onChange(next);
      }}
    >
      <SelectTrigger
        aria-label={ariaLabel}
        className={cn("w-full rounded-none bg-card text-xs", className)}
      >
        <SelectValue>{PERMISSION_LABELS[value]}</SelectValue>
      </SelectTrigger>
      <SelectContent className="rounded-none">
        {GROUP_PERMISSIONS.map((permission) => (
          <SelectItem key={permission} value={permission} className="rounded-none py-2">
            <span className="flex flex-col items-start">
              <span className="text-sm font-medium">{PERMISSION_LABELS[permission]}</span>
              <span className="text-xs text-muted-foreground">
                {PERMISSION_DESCRIPTIONS[permission]}
              </span>
            </span>
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
