"use client";

import { X } from "lucide-react";
import { useCashFlowView } from "@/hooks";
import { Category } from "../quick-transaction/card-invoices";
import { Expenses } from "../quick-transaction/expenses";
import { ExtraExpenses } from "../quick-transaction/extra-expenses";
import { Receivables } from "../quick-transaction/receivables";
import type { PanelKey } from "../types";
import { DetailPanelProps } from "./types";

const TITLES: Record<PanelKey, string> = {
  card: "Cartões e faturas",
  expenses: "Contas fixas",
  extras: "Gastos extras",
  receivables: "Recebíveis",
};

/**
 * DetailPanel - Opens below the summary cards (no dialog, friendlier on phones)
 * and closes with the X button on the title row, so the content uses the full width.
 */
export function DetailPanel({ panel, onClose }: DetailPanelProps) {
  const view = useCashFlowView();
  // One wallet at a time (own or one person of a group); only "Pode editar" changes others'
  const idUserWallet = view.walletIds.length === 1 ? view.walletIds[0] : undefined;
  const readOnly = view.editWalletId === null;

  return (
    <section
      id="cash-flow-details"
      aria-label={TITLES[panel]}
      className="flex flex-col gap-5 border border-primary bg-card p-4 sm:p-6"
    >
      <header className="flex items-center justify-between gap-3">
        <h2 className="text-base font-bold">{TITLES[panel]}</h2>
        <button
          type="button"
          aria-label="Fechar detalhes"
          onClick={onClose}
          className="flex size-10 shrink-0 items-center justify-center border border-input transition-colors hover:bg-muted"
        >
          <X className="size-4" />
        </button>
      </header>

      {panel === "card" && <Category idUserWallet={idUserWallet} readOnly={readOnly} />}
      {panel === "expenses" && (
        <Expenses
          targetLabel="Contas"
          listTitle="Contas cadastradas"
          idUserWallet={idUserWallet}
          readOnly={readOnly}
        />
      )}
      {panel === "extras" && (
        <ExtraExpenses
          targetLabel="Gasto extra"
          listTitle="Gastos extras cadastrados"
          idUserWallet={idUserWallet}
          readOnly={readOnly}
        />
      )}
      {panel === "receivables" && (
        <Receivables
          targetLabel="Recebíveis"
          listTitle="Recebíveis cadastrados"
          idUserWallet={idUserWallet}
          readOnly={readOnly}
        />
      )}
    </section>
  );
}
