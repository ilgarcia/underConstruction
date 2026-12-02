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
  useMonthSnapshotSync,
  useWalletModules,
  useMealVoucher,
} from "@/hooks";
import { Paper } from "@/components/custom";
import { CashFlowChart } from "./cash-flow-chart";
import {
  daysUntilEndOfMonth,
  simulateCashFlow,
  toMonthSummaries,
} from "./cash-flow-chart/simulate";
import { getMissingInvoices } from "@/helpers/invoice";
import { summarizeMealVoucher } from "@/helpers/meal-voucher";
import { formatCurrency } from "@/helpers/currency";
import { MonthSummary } from "./month-summary";
import { HistoryLink } from "./history-link";
import { SummaryCards } from "./summary-cards";
import { DetailPanel } from "./detail-panel";
import { MealVoucher } from "./meal-voucher";
import { SectionNav } from "./section-nav";
import type { SectionNavItem } from "./section-nav/types";
import type { PanelKey } from "./types";

/** Months projected: enough for the 6-month chart, which also covers the 9-week one. */
const MONTHS_AHEAD = 6;

/** Months summarized below the chart: the rest of this one and the next. */
const SUMMARY_MONTHS = 2;

/** Sections reachable from the bar at the top; the meal voucher only when its module is on. */
const SECTION_IDS = {
  summary: "resumo",
  projection: "projecao",
  months: "meses",
  mealVoucher: "vale-refeicao",
} as const;

/** Leaves room for the sticky bars (mobile header + section bar) when jumping to a section. */
const SECTION_CLASS = "scroll-mt-28 sm:scroll-mt-14";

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
  const { isEnabled } = useWalletModules(walletId);
  const showMealVoucher = isEnabled("meal_voucher");
  const { mealVoucher, isLoading: isMealVoucherLoading } = useMealVoucher(
    walletId,
    showMealVoucher,
  );

  // Kept apart from the projection: the voucher doesn't pay bills
  const mealVoucherSummary = React.useMemo(
    () =>
      summarizeMealVoucher(
        mealVoucher ? Number(mealVoucher.vl_balance) : 0,
        mealVoucher?.vl_day ?? 1,
        startDate,
      ),
    [mealVoucher, startDate],
  );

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

  /** Invoices in the projection with no launched amount yet: the user types them by hand. */
  const missingInvoices = React.useMemo(() => {
    const end = projection[projection.length - 1]?.date;
    return end ? getMissingInvoices(creditCards, invoices, startDate, end) : [];
  }, [projection, creditCards, invoices, startDate]);

  const months = React.useMemo(
    () => toMonthSummaries(projection, initialBalance, SUMMARY_MONTHS),
    [projection, initialBalance],
  );

  // Keeps this month's row of the history up to date (frozen once the month ends)
  useMonthSnapshotSync({
    walletId,
    today: startDate,
    month: months[0],
    receivables,
    expenses,
    extraExpenses,
    creditCards,
    creditCardBalances,
    invoices,
  });

  // Nothing to project until the wallet arrives (also keeps server and client renders equal)
  const isLoading = isWalletLoading || !wallet;

  const togglePanel = (panel: PanelKey) => {
    setOpenPanel((current) => (current === panel ? null : panel));
  };

  const sections: SectionNavItem[] = [
    { id: SECTION_IDS.summary, label: "Resumo" },
    { id: SECTION_IDS.projection, label: "Projeção" },
    { id: SECTION_IDS.months, label: "Meses" },
    ...(showMealVoucher
      ? [
          {
            id: SECTION_IDS.mealVoucher,
            label: "VR",
            badge: mealVoucher ? `${formatCurrency(mealVoucherSummary.perDay)}/dia` : undefined,
          },
        ]
      : []),
  ];

  return (
    <div className="flex flex-col gap-6">
      <SectionNav items={sections} />

      <div id={SECTION_IDS.summary} className={SECTION_CLASS}>
        <SummaryCards
          openPanel={openPanel}
          onToggle={togglePanel}
          details={
            openPanel && <DetailPanel panel={openPanel} onClose={() => setOpenPanel(null)} />
          }
        />
      </div>

      <div id={SECTION_IDS.projection} className={SECTION_CLASS}>
        <Paper>
          <CashFlowChart
            projection={projection}
            initialBalance={initialBalance}
            missingInvoices={missingInvoices}
            isLoading={isLoading}
          />
        </Paper>
      </div>

      <div id={SECTION_IDS.months} className={SECTION_CLASS}>
        <Paper title="Resumo dos meses" subtitle="O que entra e sai, agrupado por tipo">
          <MonthSummary
            months={months}
            missingInvoices={missingInvoices}
            isLoading={isLoading}
          />
          <HistoryLink walletId={walletId} />
        </Paper>
      </div>

      {showMealVoucher && (
        <div id={SECTION_IDS.mealVoucher} className={SECTION_CLASS}>
          <Paper
            title="Vale-refeição"
            subtitle="Fora da projeção: não entra no saldo nem no gráfico"
          >
            <MealVoucher
              walletId={walletId}
              mealVoucher={mealVoucher}
              summary={mealVoucherSummary}
              isLoading={isMealVoucherLoading}
            />
          </Paper>
        </div>
      )}
    </div>
  );
}
