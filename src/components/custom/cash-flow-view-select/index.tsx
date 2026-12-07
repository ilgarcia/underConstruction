"use client";

import Link from "next/link";
import { ChevronDown, Settings2, User, Users } from "lucide-react";
import { cn } from "@/lib/utils";
import { joinNames } from "@/helpers/groups";
import {
  useCashFlowView,
  useCashFlowViewOptions,
  useCashFlowViewSelect,
  type CashFlowViewSelection,
} from "@/hooks";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { CashFlowViewSelectProps } from "./types";

/** A choice as the radio group's value: "self", "group:<id>" or "member:<group>:<user>". */
function toValue(selection: CashFlowViewSelection): string {
  if (selection.kind === "group") return `group:${selection.id_group}`;
  if (selection.kind === "member") return `member:${selection.id_group}:${selection.id_user}`;
  return "self";
}

function fromValue(value: string): CashFlowViewSelection {
  const [kind, id_group, id_user] = value.split(":");
  if (kind === "group" && id_group) return { kind: "group", id_group };
  if (kind === "member" && id_group && id_user) return { kind: "member", id_group, id_user };
  return { kind: "self" };
}

const ITEM_CLASS = "items-start gap-2.5 px-3 py-2.5 data-[state=checked]:bg-accent";

/**
 * CashFlowViewSelect - Picker at the top of the Fluxo de Caixa: "Só eu", each group that
 * shares the Fluxo de Caixa (clicking its name picks the whole group) and, below it, each
 * other person of the group. Without such a group it only links to the group pages.
 */
export function CashFlowViewSelect({ className }: CashFlowViewSelectProps) {
  const view = useCashFlowView();
  const { groups } = useCashFlowViewOptions();
  const select = useCashFlowViewSelect();
  const isShared = !view.isSelf;

  return (
    <div className={cn("shrink-0", className)}>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="outline"
            aria-label={`Escolher de quem ver o fluxo. Agora: ${view.label}`}
            className={cn(
              "h-9 w-64 justify-between gap-2 rounded-none px-3 font-semibold",
              isShared && "border-primary",
            )}
          >
            {isShared ? <Users className="size-4" /> : <User className="size-4" />}
            <span className="flex-1 truncate text-left text-sm">{view.label}</span>
            <ChevronDown className="size-4 opacity-60" />
          </Button>
        </DropdownMenuTrigger>

        <DropdownMenuContent align="end" className="w-72 rounded-none">
          <DropdownMenuRadioGroup
            value={toValue(view.selection)}
            onValueChange={(value) => select(fromValue(value))}
          >
            <DropdownMenuRadioItem value="self" className={ITEM_CLASS}>
              <User className="mt-0.5 size-4" />
              <span className="flex flex-col gap-0.5">
                <span className="font-bold">Só eu</span>
                <span className="text-muted-foreground">Seus próprios dados</span>
              </span>
            </DropdownMenuRadioItem>

            {groups.map((group) => {
              const others = group.members.filter((member) => !member.is_self);
              return (
                <div key={group.id_group} className="border-t border-border">
                  <DropdownMenuRadioItem
                    value={toValue({ kind: "group", id_group: group.id_group })}
                    className={ITEM_CLASS}
                  >
                    <Users className="mt-0.5 size-4" />
                    <span className="flex min-w-0 flex-col gap-0.5">
                      <span className="truncate font-bold">{group.ds_name}</span>
                      <span className="text-muted-foreground">
                        Grupo inteiro: {joinNames(group.members.map((m) => m.ds_name))}
                      </span>
                    </span>
                  </DropdownMenuRadioItem>
                  {others.map((member) => (
                    <DropdownMenuRadioItem
                      key={member.id_user}
                      value={toValue({
                        kind: "member",
                        id_group: group.id_group,
                        id_user: member.id_user,
                      })}
                      className="py-2 pl-9 pr-8 data-[state=checked]:bg-accent"
                    >
                      <span className="truncate">{member.ds_name}</span>
                    </DropdownMenuRadioItem>
                  ))}
                </div>
              );
            })}
          </DropdownMenuRadioGroup>

          <DropdownMenuSeparator className="my-0" />
          <DropdownMenuItem asChild className="px-3 py-2.5 text-muted-foreground">
            <Link href="/groups">
              <Settings2 className="size-4" />
              {groups.length === 0 ? "Criar um grupo para compartilhar" : "Gerenciar grupos"}
            </Link>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}
