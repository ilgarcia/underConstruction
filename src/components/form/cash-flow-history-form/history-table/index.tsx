"use client";

import { cn } from "@/lib/utils";
import { formatCurrency } from "@/helpers/currency";
import { formatMonthShort } from "@/helpers/month";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { HistoryTableProps } from "./types";

const NUMBER_CELL = "text-right font-mono whitespace-nowrap";

function formatChange(change: number): string {
  const sign = change > 0 ? "+" : change < 0 ? "−" : "";
  return `${sign} ${formatCurrency(Math.abs(change))}`.trim();
}

/** Month by month: income, each kind of outflow, the closing balance and how it changed. */
export function HistoryTable({ rows }: HistoryTableProps) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Mês</TableHead>
          <TableHead className="text-right">Entradas</TableHead>
          <TableHead className="text-right">Contas fixas</TableHead>
          <TableHead className="text-right">Cartão</TableHead>
          <TableHead className="text-right">Extras</TableHead>
          <TableHead className="text-right">Saldo final</TableHead>
          <TableHead className="text-right">Variação</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.map(({ snapshot, month, isCurrent, change }) => (
          <TableRow key={snapshot.dt_month}>
            <TableCell className="whitespace-nowrap font-semibold">
              {formatMonthShort(month)}
              {isCurrent && (
                <span className="ml-2 text-xs font-normal text-muted-foreground">em curso</span>
              )}
            </TableCell>
            <TableCell className={cn(NUMBER_CELL, "text-success")}>
              {formatCurrency(Number(snapshot.vl_receivables))}
            </TableCell>
            <TableCell className={NUMBER_CELL}>
              {formatCurrency(Number(snapshot.vl_expenses))}
            </TableCell>
            <TableCell className={NUMBER_CELL}>{formatCurrency(Number(snapshot.vl_card))}</TableCell>
            <TableCell className={NUMBER_CELL}>
              {formatCurrency(Number(snapshot.vl_extra))}
            </TableCell>
            <TableCell
              className={cn(
                NUMBER_CELL,
                "font-semibold",
                Number(snapshot.vl_closing) < 0 ? "text-destructive" : "text-primary",
              )}
            >
              {formatCurrency(Number(snapshot.vl_closing))}
            </TableCell>
            <TableCell
              className={cn(
                NUMBER_CELL,
                change === null && "text-muted-foreground",
                change !== null && change < 0 && "text-destructive",
                change !== null && change > 0 && "text-success",
              )}
            >
              {change === null ? "—" : formatChange(change)}
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
