"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Blocks,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  ShieldCheck,
  Sun,
  User as UserIcon,
  Users,
} from "lucide-react";
import { useTheme } from "next-themes";
import { signOut } from "next-auth/react";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Logo } from "@/components/custom/logo";
import { useUser } from "@/hooks/user";
import { canManageAccess } from "@/helpers/access";
import { cn } from "@/lib/utils";
import { MobileNavProps } from "./types";

const ITEM_CLASS =
  "flex w-full items-center gap-3 px-5 py-3.5 text-sm font-semibold transition-colors " +
  "hover:bg-accent focus-visible:bg-accent focus-visible:outline-none";

/**
 * Mobile-only top bar (hidden from `sm` up, where the sidebar takes over).
 * The hamburger on the right opens a right-side drawer with navigation and account actions.
 */
export function MobileNav({ user }: MobileNavProps) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const { setTheme, theme } = useTheme();
  // Admin entry: only owners and administrators (the /admin page and API check again)
  const { ds_role } = useUser();
  const showAdmin = canManageAccess(ds_role);

  const navItems = [
    { href: "/cash-flow", label: "Fluxo de Caixa", icon: LayoutDashboard, show: true },
    { href: "/groups", label: "Grupos", icon: Users, show: true },
    { href: "/modules", label: "Módulos", icon: Blocks, show: true },
    { href: "/admin", label: "Admin", icon: ShieldCheck, show: showAdmin },
  ];

  return (
    <header className="sticky top-0 z-40 flex h-14 items-center justify-between border-b bg-background px-4 sm:hidden">
      <Link href="/cash-flow" className="flex items-center gap-2 font-bold text-foreground">
        <Logo className="h-7 w-7" />
        <span>Peach Organizer</span>
      </Link>

      <Sheet open={open} onOpenChange={setOpen}>
        <SheetTrigger asChild>
          <Button variant="ghost" size="icon-lg" aria-label="Abrir menu">
            <Menu className="size-6" />
          </Button>
        </SheetTrigger>

        <SheetContent side="right" className="w-4/5 gap-0 p-0">
          <div className="flex items-center gap-3 border-b px-5 pt-14 pb-5">
            <Avatar className="h-10 w-10 rounded-full">
              {user?.image && <AvatarImage src={user.image} alt={user.name || "Usuário"} />}
              <AvatarFallback>
                <UserIcon className="h-4 w-4" />
              </AvatarFallback>
            </Avatar>
            <div className="flex min-w-0 flex-col">
              <SheetTitle className="truncate text-sm font-bold">
                {user?.name || "Usuário"}
              </SheetTitle>
              <SheetDescription className="truncate">{user?.email || ""}</SheetDescription>
            </div>
          </div>

          <nav className="flex flex-col py-2" aria-label="Menu principal">
            {navItems
              .filter((item) => item.show)
              .map(({ href, label, icon: Icon }) => {
                const active = pathname.startsWith(href);
                return (
                  <Link
                    key={href}
                    href={href}
                    onClick={() => setOpen(false)}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      ITEM_CLASS,
                      active && "bg-accent text-accent-foreground shadow-[inset_3px_0_0_var(--primary)]",
                    )}
                  >
                    <Icon className="h-5 w-5" />
                    {label}
                  </Link>
                );
              })}
          </nav>

          <div className="mt-auto flex flex-col border-t py-2">
            <button
              type="button"
              onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
              className={ITEM_CLASS}
            >
              {theme === "dark" ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
              {theme === "dark" ? "Modo Claro" : "Modo Escuro"}
            </button>
            <button
              type="button"
              onClick={() => signOut({ callbackUrl: "/" })}
              className={cn(ITEM_CLASS, "text-destructive")}
            >
              <LogOut className="h-5 w-5" />
              Sair
            </button>
          </div>
        </SheetContent>
      </Sheet>
    </header>
  );
}
