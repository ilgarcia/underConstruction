"use client";

import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { Spinner } from "@/components/ui/spinner";
import { cn } from "@/lib/utils";
import { GroupListProps } from "./types";

/** "Você, Ana e Bruno" from the active people of a group. */
function joinNames(names: string[]): string {
  if (names.length <= 1) return names[0] ?? "";
  return `${names.slice(0, -1).join(", ")} e ${names[names.length - 1]}`;
}

/** One row per group, linking to the group screen. */
export function GroupList({ groups, isLoading, error }: GroupListProps) {
  if (isLoading) {
    return (
      <div className="flex items-center gap-2 py-6 text-xs text-muted-foreground">
        <Spinner /> Carregando grupos...
      </div>
    );
  }

  if (error) return <p className="py-6 text-xs text-destructive">{error}</p>;

  if (groups.length === 0) {
    return (
      <p className="py-6 text-xs text-muted-foreground">
        Você ainda não está em nenhum grupo. Crie um em &quot;Novo grupo&quot;.
      </p>
    );
  }

  return (
    <ul className="flex flex-col gap-2.5">
      {groups.map((group) => {
        const pending =
          group.pending_count > 0
            ? ` e mais ${group.pending_count} aguardando confirmação`
            : "";
        return (
          <li key={group.id_group}>
            <Link
              href={`/groups/${group.id_group}`}
              className={cn(
                "flex items-center gap-4 border border-border bg-card p-4 transition-colors",
                "hover:border-primary focus-visible:border-primary focus-visible:outline-none",
              )}
            >
              <span
                aria-hidden="true"
                className={cn(
                  "flex size-10 shrink-0 items-center justify-center bg-muted",
                  "text-sm font-bold text-foreground",
                )}
              >
                {group.ds_name.charAt(0).toUpperCase()}
              </span>
              <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                <span className="truncate text-sm font-semibold">{group.ds_name}</span>
                <span className="truncate text-xs text-muted-foreground">
                  {joinNames(group.member_names)}
                  {pending}
                  {group.is_creator ? "" : ` · criado por ${group.creator_name}`}
                </span>
              </span>
              <ChevronRight className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
