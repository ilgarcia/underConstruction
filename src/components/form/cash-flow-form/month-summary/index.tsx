"use client";

import { TriangleAlertIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { formatCurrency } from "@/helpers/currency";
import { formatDateShort } from "@/helpers/date";
import { formatMonthLong, toMonthKey } from "@/helpers/month";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Progress } from "@/components/ui/progress";
import { Spinner } from "@/components/ui/spinner";
import type { CashFlowKind } from "../cash-flow-chart/types";
import type { MonthColumnProps, MonthSummaryProps } from "./types";

/** Order and labels of each kind of movement. */
const GROUPS: { kind: CashFlowKind; label: string; sign: "+" | "−" }[] = [
  { kind: "receivable", label: "Entradas", sign: "+" },
  { kind: "expense", label: "Contas fixas", sign: "−" },
  { kind: "card", label: "Faturas do cartão", sign: "−" },
  { kind: "extra", label: "Gastos extras", sign: "−" },
];

function capitalize(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

interface RowProps {
  label: string;
  count?: number;
  value: string;
  className?: string;
}

function Row({ label, count, value, className }: RowProps) {
  return (
    <div className="flex items-baseline justify-between gap-3 px-4 py-2.5 text-sm">
      <span className="text-muted-foreground">
        {label}
        {count ? <span className="ml-1.5 text-xs">· {count}</span> : null}
      </span>
      <span className={cn("whitespace-nowrap font-mono font-semibold", className)}>{value}</span>
    </div>
  );
}

/**
 * One month as a block of three parts: the movements by kind, the closing balance, and the
 * details (biggest bills, lowest point, how much of the income is committed).
 */
function MonthColumn({ summary, isCurrent, missingCards }: MonthColumnProps) {
  const ratio = summary.committedRatio;

  return (
    <section className="flex flex-col border border-border">
      <header className="flex items-baseline justify-between gap-2 bg-muted px-4 py-3">
        <h4 className="text-base font-semibold">{capitalize(formatMonthLong(summary.month))}</h4>
        <span className="text-xs text-muted-foreground">
          {isCurrent ? `hoje → ${formatDateShort(summary.to)}` : "mês inteiro"}
        </span>
      </header>

      {missingCards.length > 0 && (
        <Alert variant="warning" className="border-x-0 border-t-0">
          <TriangleAlertIcon />
          <AlertTitle>
            {missingCards.length === 1 ? "Fatura não lançada" : "Faturas não lançadas"}
          </AlertTitle>
          <AlertDescription>
            <p>
              {missingCards.join(", ")}: só as recorrências entram na conta até você lançar o
              valor.
            </p>
          </AlertDescription>
        </Alert>
      )}

      <div className="flex flex-col divide-y divide-border">
        <Row label="Começa com" value={formatCurrency(summary.opening)} />
        {GROUPS.map(({ kind, label, sign }) => {
          const group = summary.groups[kind];
          const hasItems = group.count > 0;
          return (
            <Row
              key={kind}
              label={label}
              count={group.count}
              value={hasItems ? `${sign} ${formatCurrency(group.total)}` : "—"}
              className={cn(
                !hasItems && "text-muted-foreground",
                hasItems && kind === "receivable" && "text-success",
              )}
            />
          );
        })}
      </div>

      <div
        className={cn(
          "flex items-baseline justify-between gap-3",
          "border-y border-border bg-primary/10 px-4 py-3",
        )}
      >
        <span className="text-sm font-bold">Fecha o mês com</span>
        <span
          className={cn(
            "whitespace-nowrap font-mono text-lg font-bold",
            summary.closing < 0 ? "text-destructive" : "text-primary",
          )}
        >
          {formatCurrency(summary.closing)}
        </span>
      </div>

      <div className="flex flex-1 flex-col gap-3 px-4 py-4">
        {summary.topOutflows.length > 0 ? (
          <div className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
            <span>Maiores:</span>
            {summary.topOutflows.map((e, i) => (
              <span key={`${e.description}-${i}`} className="bg-muted px-2 py-0.5 text-foreground">
                {e.description}{" "}
                <span className="whitespace-nowrap font-mono font-semibold">
                  {formatCurrency(Math.abs(e.amount))}
                </span>
              </span>
            ))}
          </div>
        ) : (
          <span className="text-xs text-muted-foreground">Sem saídas previstas</span>
        )}

        <div className="flex items-baseline justify-between gap-3 text-sm">
          <span className="text-muted-foreground">
            Menor saldo · {formatDateShort(summary.lowest.date)}
          </span>
          <span
            className={cn(
              "whitespace-nowrap font-mono font-semibold",
              summary.lowest.value < 0 && "text-destructive",
            )}
          >
            {formatCurrency(summary.lowest.value)}
          </span>
        </div>

        {ratio !== null && ratio > 0 && (
          <div className="flex flex-col gap-1.5">
            <Progress
              value={Math.min(ratio, 1) * 100}
              aria-label="Entradas comprometidas"
              className={cn(
                "h-1.5 bg-muted",
                ratio > 1 && "[&>[data-slot=progress-indicator]]:bg-destructive",
              )}
            />
            <span className="text-xs text-muted-foreground">
              {Math.round(ratio * 100)}% das entradas do mês já comprometidas
            </span>
          </div>
        )}
      </div>
    </section>
  );
}

/**
 * Summary of the rest of this month and the whole next one, grouped by kind instead of
 * listing every bill, so it keeps the same size however many bills there are.
 */
export function MonthSummary({ months, missingInvoices, isLoading }: MonthSummaryProps) {
  if (isLoading || months.length === 0) {
    return (
      <div className="flex h-40 items-center justify-center">
        <Spinner className="size-6 text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
      {months.map((summary, i) => (
        <MonthColumn
          key={summary.month.toISOString()}
          summary={summary}
          isCurrent={i === 0}
          missingCards={missingInvoices
            .filter((m) => m.monthKey === toMonthKey(summary.month))
            .map((m) => m.cardName)}
        />
      ))}
    </div>
  );
}
