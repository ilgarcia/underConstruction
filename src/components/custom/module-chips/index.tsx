"use client";

import { Check } from "lucide-react";
import { GROUP_MODULES, normalizeGroupModules, type GroupModuleKey } from "@/helpers/groups";
import { cn } from "@/lib/utils";
import { ModuleChipsProps } from "./types";

/**
 * Picks the modules of a group as compact toggle chips, so a long list still fits.
 * The link on top selects or clears all of them at once.
 */
export function ModuleChips({
  value,
  onChange,
  disabled = false,
  label = "Módulos que o grupo acessa",
}: ModuleChipsProps) {
  const total = GROUP_MODULES.length;
  const allSelected = value.length === total;

  const toggle = (key: GroupModuleKey) => {
    const next = value.includes(key) ? value.filter((item) => item !== key) : [...value, key];
    onChange(normalizeGroupModules(next));
  };

  const toggleAll = () => {
    onChange(allSelected ? [] : GROUP_MODULES.map((module) => module.key));
  };

  return (
    <div role="group" aria-label={label} className="flex flex-col gap-2">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          {label}
        </span>
        <span className="text-xs text-muted-foreground">
          {value.length} de {total}
          {!disabled && (
            <>
              {" · "}
              <button
                type="button"
                onClick={toggleAll}
                className="font-semibold text-foreground underline-offset-2 hover:underline"
              >
                {allSelected ? "Desmarcar todos" : "Marcar todos"}
              </button>
            </>
          )}
        </span>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {GROUP_MODULES.map((module) => {
          const isOn = value.includes(module.key);
          return (
            <button
              key={module.key}
              type="button"
              aria-pressed={isOn}
              disabled={disabled}
              onClick={() => toggle(module.key)}
              className={cn(
                "inline-flex h-8 items-center gap-1.5 rounded-none border px-2.5 text-xs",
                "transition-colors focus-visible:outline-none focus-visible:ring-1",
                "focus-visible:ring-ring disabled:cursor-not-allowed",
                isOn
                  ? "border-primary bg-accent font-semibold text-accent-foreground"
                  : "border-input bg-card text-muted-foreground hover:text-foreground",
              )}
            >
              {isOn && <Check className="size-3.5" aria-hidden="true" />}
              {module.title}
            </button>
          );
        })}
      </div>
    </div>
  );
}
