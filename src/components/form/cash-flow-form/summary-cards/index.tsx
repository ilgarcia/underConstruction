"use client";

import * as React from "react";
import { ChevronDown, ChevronUp } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { formatCurrency } from "@/helpers/currency";
import {
  formatMonthShort,
  isActiveInMonth,
  toMonthKey,
  type MonthlyFrequency,
} from "@/helpers/month";
import { summarizeMonthExpenses } from "@/helpers/expense-payment";
import { summarizeMonthReceivables } from "@/helpers/receivable-payment";
import { AutoSaveInput } from "@/components/custom";
import {
  useWalletUpdate,
  useCashFlowView,
  useCashFlowViewData,
  useCashFlowWallets,
  useInvoiceScheduleFrom,
} from "@/hooks";
import type { PanelKey } from "../types";
import { NextInvoice } from "./next-invoice";
import { SummaryCardsProps } from "./types";

/**
 * Order of each card on phones (single column), leaving odd slots free so the open card's
 * detail box can sit right below it. From sm up the cards keep their natural order.
 */
const TILE_ORDER = {
  balance: "order-1",
  card: "order-3",
  expenses: "order-5",
  extras: "order-7",
  receivables: "order-9",
} as const;

const DETAILS_ORDER: Record<PanelKey, string> = {
  card: "order-4",
  expenses: "order-6",
  extras: "order-8",
  receivables: "order-10",
};

function Tile({
  active,
  order,
  children,
}: {
  active?: boolean;
  order: keyof typeof TILE_ORDER;
  children: React.ReactNode;
}) {
  return (
    <div
      className={cn(
        "flex flex-col gap-2.5 border bg-card p-4 sm:order-none",
        TILE_ORDER[order],
        active ? "border-primary" : "border-border",
      )}
    >
      {children}
    </div>
  );
}

function ToggleButton({
  panel,
  label,
  openPanel,
  onToggle,
}: {
  panel: PanelKey;
  label: string;
} & SummaryCardsProps) {
  const isOpen = openPanel === panel;
  return (
    <button
      type="button"
      aria-expanded={isOpen}
      aria-controls="cash-flow-details"
      onClick={() => onToggle(panel)}
      className="mt-auto flex h-10 items-center justify-between border border-input px-3 text-left text-sm font-semibold transition-colors hover:bg-muted"
    >
      {isOpen ? "Fechar" : label}
      {isOpen ? <ChevronUp className="size-4" /> : <ChevronDown className="size-4" />}
    </button>
  );
}

/**
 * SummaryCards - The month at a glance. Balance saves on blur; the other
 * cards open their details inline instead of in a dialog: right below the card on phones, below
 * all cards from sm up.
 */
export function SummaryCards({ openPanel, onToggle, details }: SummaryCardsProps) {
  const view = useCashFlowView();
  const { updateBalance } = useWalletUpdate();
  const {
    receivables,
    expenses,
    expensePayments,
    receivablePayments,
    extraExpenses,
    creditCards,
    ...lists
  } = useCashFlowViewData(view.walletIds);
  const { wallets, totalBalance } = useCashFlowWallets(view.walletIds);
  const getSchedule = useInvoiceScheduleFrom(lists.invoices, lists.creditCardBalances);
  // The whole group is a sum: its items open one person at a time
  const showDetails = view.selection.kind !== "group";
  const balanceWalletId = wallets.length === 1 ? view.editWalletId : null;

  const today = new Date();
  const monthKey = toMonthKey(today);
  const monthShort = formatMonthShort(today).split("/")[0];
  const sumActive = (items: (MonthlyFrequency & { vl_amount: number })[]) =>
    items
      .filter((i) => isActiveInMonth(i, monthKey))
      .reduce((sum, i) => sum + Number(i.vl_amount), 0);
  const totalExtras = sumActive(extraExpenses);
  // Fixed bills of this month: still to pay vs. marked as paid (or whose day already passed)
  const fixedBills = summarizeMonthExpenses(expenses, expensePayments, today);
  // Receivables of this month: still to come vs. marked as received (or whose day already passed)
  const monthReceivables = summarizeMonthReceivables(receivables, receivablePayments, today);

  const saveBalance = async (value: number | string) => {
    if (!balanceWalletId) return;
    try {
      await updateBalance(balanceWalletId, Number(value));
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erro ao salvar o saldo.");
      throw err;
    }
  };

  return (
    <section
      aria-label="Resumo do mês"
      className="grid grid-cols-1 gap-3 sm:grid-cols-[repeat(auto-fit,minmax(200px,1fr))]"
    >
      <Tile order="balance">
        <AutoSaveInput
          key={view.walletIds.join("|")}
          label={showDetails ? "Saldo em conta" : "Saldo somado"}
          value={totalBalance}
          onSave={saveBalance}
          disabled={!balanceWalletId}
        />
      </Tile>

      <Tile order="card" active={openPanel === "card"}>
        <NextInvoice creditCards={creditCards} getSchedule={getSchedule} />
        {showDetails && (
          <ToggleButton
            panel="card"
            label="Ver faturas e cartões"
            openPanel={openPanel}
            onToggle={onToggle}
          />
        )}
      </Tile>

      <Tile order="expenses" active={openPanel === "expenses"}>
        <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          Contas fixas · {monthShort}
        </span>
        <span className="font-mono text-xl font-bold">− {formatCurrency(fixedBills.pending)}</span>
        <span className="text-xs text-muted-foreground">
          Falta pagar · já pago{" "}
          <span className="font-mono text-success">{formatCurrency(fixedBills.paid)}</span>
        </span>
        {showDetails && (
          <ToggleButton
            panel="expenses"
            label="Ver contas"
            openPanel={openPanel}
            onToggle={onToggle}
          />
        )}
      </Tile>

      <Tile order="extras" active={openPanel === "extras"}>
        <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          Gastos extras · {monthShort}
        </span>
        <span className="font-mono text-xl font-bold">− {formatCurrency(totalExtras)}</span>
        {showDetails && (
          <ToggleButton
            panel="extras"
            label="Ver gastos extras"
            openPanel={openPanel}
            onToggle={onToggle}
          />
        )}
      </Tile>

      <Tile order="receivables" active={openPanel === "receivables"}>
        <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          Recebíveis · {monthShort}
        </span>
        <span className="font-mono text-xl font-bold text-success">
          + {formatCurrency(monthReceivables.pending)}
        </span>
        <span className="text-xs text-muted-foreground">
          Falta receber · já recebido{" "}
          <span className="font-mono text-success">
            {formatCurrency(monthReceivables.received)}
          </span>
        </span>
        {showDetails && (
          <ToggleButton
            panel="receivables"
            label="Ver recebíveis"
            openPanel={openPanel}
            onToggle={onToggle}
          />
        )}
      </Tile>

      {openPanel && details && (
        <div className={cn("col-span-full sm:order-last", DETAILS_ORDER[openPanel])}>{details}</div>
      )}
    </section>
  );
}
