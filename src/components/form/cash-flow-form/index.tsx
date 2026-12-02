"use client";

import * as React from "react";
import {
  useWalletInit,
  useReceivableList,
  useExpensesList,
  useExtraExpenseList,
  useCreditCardInit,
  useCreditCardInvoices,
  useCardCharges,
  useExpensePaymentList,
} from "@/hooks";
import { Paper } from "@/components/custom";
import { CashFlowChart } from "./cash-flow-chart";
import {
  daysUntilEndOfMonth,
  simulateCashFlow,
  toMonthSummaries,
} from "./cash-flow-chart/simulate";
import { MonthSummary } from "./month-summary";
import { SummaryCards } from "./summary-cards";
import { DetailPanel } from "./detail-panel";
import type { PanelKey } from "./types";

/** Months projected: enough for the 6-month chart, which also covers the 9-week one. */
const MONTHS_AHEAD = 6;

/** Months summarized below the chart: the rest of this one and the next. */
const SUMMARY_MONTHS = 2;

export function CashFlowForm() {
  const [openPanel, setOpenPanel] = React.useState<PanelKey | null>(null);
  const [startDate] = React.useState(() => {
    const today = new Date();
    return new Date(today.getFullYear(), today.getMonth(), today.getDate());
  });

  const { wallet, isLoading: isWalletLoading } = useWalletInit();
  const walletId = wallet?.id_user_wallet;
  const initialBalance = wallet?.vl_balance ? Number(wallet.vl_balance) : 0;
  const { receivables } = useReceivableList(walletId);
  const { expenses } = useExpensesList(walletId);
  const { extraExpenses } = useExtraExpenseList(walletId);
  const { creditCards } = useCreditCardInit(walletId);
  const { invoices } = useCreditCardInvoices(walletId);
  const creditCardBalances = useCardCharges(walletId);
  const { payments: expensePayments } = useExpensePaymentList(walletId);

  const projection = React.useMemo(
    () =>
      simulateCashFlow({
        startDate,
        days: daysUntilEndOfMonth(startDate, MONTHS_AHEAD),
        initialBalance,
        receivables,
        expenses,
        extraExpenses,
        creditCards,
        creditCardBalances,
        invoices,
        expensePayments,
      }),
    [
      startDate,
      initialBalance,
      receivables,
      expenses,
      extraExpenses,
      creditCards,
      creditCardBalances,
      invoices,
      expensePayments,
    ],
  );

  const months = React.useMemo(
    () => toMonthSummaries(projection, initialBalance, SUMMARY_MONTHS),
    [projection, initialBalance],
  );

  // Nothing to project until the wallet arrives (also keeps server and client renders equal)
  const isLoading = isWalletLoading || !wallet;

  const togglePanel = (panel: PanelKey) => {
    setOpenPanel((current) => (current === panel ? null : panel));
  };

  return (
    <div className="flex flex-col gap-6">
      <SummaryCards
        openPanel={openPanel}
        onToggle={togglePanel}
        details={
          openPanel && <DetailPanel panel={openPanel} onClose={() => setOpenPanel(null)} />
        }
      />

      <Paper>
        <CashFlowChart
          projection={projection}
          initialBalance={initialBalance}
          isLoading={isLoading}
        />
      </Paper>

      <Paper title="Resumo dos meses" subtitle="O que entra e sai, agrupado por tipo">
        <MonthSummary months={months} isLoading={isLoading} />
      </Paper>
    </div>
  );
}
