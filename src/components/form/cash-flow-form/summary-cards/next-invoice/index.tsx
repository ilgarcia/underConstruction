"use client";

import * as React from "react";
import { formatCurrency } from "@/helpers/currency";
import { formatMonthLong, parseMonthKey } from "@/helpers/month";
import { NextInvoiceProps } from "./types";

const LABEL_CLASS = "text-xs font-semibold uppercase tracking-wider text-muted-foreground";

/**
 * NextInvoice - Projected total of the next invoice of every card: the launched amount plus the
 * recurring charges still to come before each card's closing. Charges whose day already passed
 * are not added again, since they are already in the launched amount. The launched amount is
 * edited in the card details ("Ver faturas e cartões"); here it only shows in the sum line.
 */
export function NextInvoice({ creditCards, getSchedule }: NextInvoiceProps) {
  const nextInvoices = creditCards
    .map((card) => ({ card, invoice: getSchedule(card, 1)[0] }))
    .filter((item) => Boolean(item.invoice));

  if (nextInvoices.length === 0) {
    return (
      <div className="flex flex-col gap-1.5">
        <span className={LABEL_CLASS}>Próxima fatura</span>
        <span className="text-sm text-muted-foreground">Nenhum cartão cadastrado</span>
      </div>
    );
  }

  const single = nextInvoices.length === 1 ? nextInvoices[0] : null;
  const months = new Set(nextInvoices.map(({ invoice }) => invoice.monthKey));
  const sameMonth =
    months.size === 1 ? formatMonthLong(parseMonthKey(nextInvoices[0].invoice.monthKey)) : null;
  const launched = nextInvoices.reduce((sum, { invoice }) => sum + invoice.launched, 0);
  const recurring = nextInvoices.reduce((sum, { invoice }) => sum + invoice.recurring, 0);
  const total = launched + recurring;

  const title = single
    ? `Próxima fatura · ${sameMonth}`
    : `Próximas faturas · ${sameMonth ?? `${nextInvoices.length} cartões`}`;

  const sumLine = `${formatCurrency(launched)} + ${formatCurrency(recurring)} recorrentes`;

  return (
    <div className="flex flex-col gap-1">
      <span className={LABEL_CLASS}>{title}</span>
      <span className="font-mono text-xl font-bold">− {formatCurrency(total)}</span>
      <span className="text-xs text-muted-foreground">{sumLine}</span>
    </div>
  );
}
