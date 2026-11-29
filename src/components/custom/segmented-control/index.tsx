import { SegmentedControlProps } from "./types";
import { cn } from "@/lib/utils";

/**
 * SegmentedControl - Equal-width options that switch between views of the same content.
 * Each option can carry a short summary, so the hidden view's key number stays visible.
 */
export function SegmentedControl({
  items,
  selectedId,
  onSelect,
  ariaLabel,
  className,
}: SegmentedControlProps) {
  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className={cn("grid auto-cols-fr grid-flow-col border border-input", className)}
    >
      {items.map((item) => {
        const selected = item.id === selectedId;
        return (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={selected}
            onClick={() => onSelect(item.id)}
            className={cn(
              "flex min-w-0 flex-col items-start gap-0.5 px-4 py-2.5 text-left transition-colors",
              "border-l border-input first:border-l-0",
              "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
              selected
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:bg-muted hover:text-foreground",
            )}
          >
            <span
              className={cn(
                "text-sm font-bold",
                selected ? "text-primary-foreground" : "text-foreground",
              )}
            >
              {item.label}
            </span>
            {item.description && (
              <span className="w-full truncate font-mono text-xs tabular-nums">
                {item.description}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
