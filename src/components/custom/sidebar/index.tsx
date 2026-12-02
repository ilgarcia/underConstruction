"use client";

import { LayoutDashboard } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { Logo, UserProfile } from "@/components/custom";
import { cn } from "@/lib/utils";
import { SidebarProps } from "./types";

const NAV_ITEMS = [
  { href: "/cash-flow", label: "Fluxo de Caixa", icon: LayoutDashboard },
];

export function Sidebar({ user }: SidebarProps) {
  const router = useRouter();
  const pathname = usePathname();

  return (
    <aside className="fixed inset-y-0 left-0 z-10 hidden w-16 flex-col border-r bg-background sm:flex">
      <div className="flex flex-col flex-1">
        <div className="flex h-16 shrink-0 items-center justify-center border-b pt-2 pb-2">
          <Logo className="h-9 w-9" />
        </div>

        <TooltipProvider delayDuration={0}>
          <nav className="flex flex-col items-center gap-4 px-2 sm:py-5 flex-1">
            {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
              // "/" also lands on the cash flow
              const active = pathname === "/" ? href === "/cash-flow" : pathname.startsWith(href);
              return (
                <Tooltip key={href}>
                  <TooltipTrigger asChild>
                    <button
                      onClick={() => router.push(href)}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "flex h-10 w-10 items-center justify-center rounded-none border-0 text-muted-foreground transition-colors hover:text-foreground md:h-12 md:w-12",
                        active && "bg-accent text-accent-foreground shadow-sm",
                      )}
                    >
                      <Icon className="h-5 w-5" />
                      <span className="sr-only">{label}</span>
                    </button>
                  </TooltipTrigger>
                  <TooltipContent side="right">{label}</TooltipContent>
                </Tooltip>
              );
            })}
          </nav>
        </TooltipProvider>
      </div>

      <UserProfile user={user} />
    </aside>
  );
}
