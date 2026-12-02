"use client";

import * as React from "react";
import { Users, UtensilsCrossed, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { Switch } from "@/components/ui/switch";
import type { ModuleKey } from "@/helpers/modules";
import { ModuleItemProps } from "./types";

const ICONS: Record<ModuleKey, LucideIcon> = {
  meal_voucher: UtensilsCrossed,
  groups: Users,
};

/** One row of the module list: icon, name, what it does and its switch (or "Em breve"). */
export function ModuleItem({ module, enabled, disabled, onToggle }: ModuleItemProps) {
  const id = React.useId();
  const Icon = ICONS[module.key];
  const isSoon = module.status === "soon";

  return (
    <li
      className={cn(
        "flex items-center gap-4 border bg-card p-4",
        enabled ? "border-primary" : "border-border",
      )}
    >
      <span
        className={cn(
          "flex size-10 shrink-0 items-center justify-center",
          enabled ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground",
        )}
      >
        <Icon className="size-5" aria-hidden />
      </span>

      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <label htmlFor={id} className={cn("font-semibold", isSoon && "text-muted-foreground")}>
          {module.title}
        </label>
        <p className="text-sm text-muted-foreground">{module.description}</p>
      </div>

      {isSoon ? (
        <span className="shrink-0 bg-muted px-2 py-0.5 text-xs font-semibold text-muted-foreground">
          Em breve
        </span>
      ) : (
        <Switch id={id} checked={enabled} disabled={disabled} onCheckedChange={onToggle} />
      )}
    </li>
  );
}
