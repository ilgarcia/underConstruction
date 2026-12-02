"use client";

import * as React from "react";
import { useMonthSnapshotList, useWalletInit } from "@/hooks";
import { parseMonthKey, toMonthKey } from "@/helpers/month";
import { Paper } from "@/components/custom";
import { Spinner } from "@/components/ui/spinner";
import { HistoryChart } from "./history-chart";
import { HistoryTable } from "./history-table";
import type { HistoryRow } from "./types";

/** Months shown: one year back. */
const MAX_MONTHS = 12;

/** Closed months needed for the chart to show a trend. */
const MIN_CHART_MONTHS = 2;

export function CashFlowHistoryForm() {
  const { wallet } = useWalletInit();
  const { snapshots, isLoading } = useMonthSnapshotList(wallet?.id_user_wallet);

  const rows = React.useMemo<HistoryRow[]>(() => {
    const currentMonth = toMonthKey(new Date());
    const recent = snapshots.slice(0, MAX_MONTHS);
    return recent.map((snapshot, i) => {
      // The list is newest first, so the month before is the next item (beyond the 12 shown too)
      const previous = snapshots[i + 1];
      return {
        snapshot,
        month: parseMonthKey(snapshot.dt_month),
        isCurrent: snapshot.dt_month >= currentMonth,
        change: previous ? Number(snapshot.vl_closing) - Number(previous.vl_closing) : null,
      };
    });
  }, [snapshots]);

  const closedRows = rows.filter((row) => !row.isCurrent);

  if (!wallet || isLoading) {
    return (
      <div className="flex h-40 items-center justify-center">
        <Spinner className="size-6 text-muted-foreground" />
      </div>
    );
  }

  if (rows.length === 0) {
    return (
      <Paper>
        <p className="text-sm text-muted-foreground">
          Ainda não há meses no histórico. Ele começa a ser gravado quando você abre o Fluxo de
          Caixa, e cada mês fica guardado assim que vira.
        </p>
      </Paper>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      {closedRows.length >= MIN_CHART_MONTHS && (
        <Paper title="Saldo final" subtitle="Como cada mês fechou">
          <HistoryChart rows={closedRows} />
        </Paper>
      )}

      <Paper
        title="Mês a mês"
        subtitle="Totais do mês inteiro, por tipo. O mês em curso muda até virar."
      >
        <HistoryTable rows={rows} />
      </Paper>
    </div>
  );
}
