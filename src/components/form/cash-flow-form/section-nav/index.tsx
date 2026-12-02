"use client";

import * as React from "react";
import { cn } from "@/lib/utils";
import { SectionNavProps } from "./types";

/**
 * SectionNav - Anchor bar that sticks to the top while the page scrolls (below the mobile
 * header on phones) and marks the section in view. Scrolls sideways when it doesn't fit.
 */
export function SectionNav({ items }: SectionNavProps) {
  const [activeId, setActiveId] = React.useState(items[0]?.id ?? "");
  const ids = items.map((item) => item.id).join(",");

  // Scroll-spy: the last section whose top passed the bars is the current one. At the very
  // bottom the last section wins, even when it is too short to reach the top.
  React.useEffect(() => {
    const sections = ids
      .split(",")
      .map((id) => document.getElementById(id))
      .filter((el): el is HTMLElement => el !== null);
    if (sections.length === 0) return;

    let frame = 0;
    const update = () => {
      frame = 0;
      const atBottom =
        window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2;
      const passed = sections.filter((section) => section.getBoundingClientRect().top <= 140);
      const current = atBottom ? sections[sections.length - 1] : passed[passed.length - 1];
      setActiveId((current ?? sections[0]).id);
    };
    const onScroll = () => {
      if (!frame) frame = window.requestAnimationFrame(update);
    };

    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, [ids]);

  const goTo = (event: React.MouseEvent<HTMLAnchorElement>, id: string) => {
    const section = document.getElementById(id);
    if (!section) return;
    event.preventDefault();
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    section.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
    setActiveId(id);
  };

  return (
    <nav
      aria-label="Seções do Fluxo de Caixa"
      className="sticky top-14 z-30 -mx-6 overflow-x-auto border-b bg-background px-6 [scrollbar-width:none] sm:top-0 sm:mx-0 sm:px-0"
    >
      <ul className="flex">
        {items.map(({ id, label, badge }) => {
          const active = activeId === id;
          return (
            <li key={id} className="shrink-0">
              <a
                href={`#${id}`}
                onClick={(event) => goTo(event, id)}
                aria-current={active ? "location" : undefined}
                className={cn(
                  "flex h-11 items-center gap-1.5 border-b-2 px-3 text-sm font-semibold whitespace-nowrap transition-colors",
                  "focus-visible:bg-accent focus-visible:outline-none",
                  active
                    ? "border-primary text-foreground"
                    : "border-transparent text-muted-foreground hover:text-foreground",
                )}
              >
                {label}
                {badge && <span className="font-mono text-xs text-primary">{badge}</span>}
              </a>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
