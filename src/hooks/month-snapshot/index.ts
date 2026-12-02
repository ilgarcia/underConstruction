import { useEffect, useMemo, useRef } from "react";
import { useIsFetching, useQuery, useQueryClient } from "@tanstack/react-query";
import { requestJson } from "@/lib/api-client";
import { cashFlowKeys } from "@/lib/query-keys";
import { toDateKey } from "@/helpers/date";
import { toMonthKey } from "@/helpers/month";
import { sumMonthTotals } from "@/helpers/month-snapshot";
import { useCashFlowMutation } from "@/hooks/cash-flow";
import type {
  MonthSnapshotPayload,
  MonthSnapshotRecord,
  MonthSnapshotSyncInput,
  UseMonthSnapshotListResult,
} from "./types";

const ENDPOINT = "/api/cash-flow/month-snapshot";

/** The month history of the wallet, newest month first. */
function useMonthSnapshotList(idUserWallet: string | undefined): UseMonthSnapshotListResult {
  const query = useQuery({
    queryKey: cashFlowKeys.monthSnapshots.list(idUserWallet ?? ""),
    queryFn: () =>
      requestJson<MonthSnapshotRecord[]>(
        `${ENDPOINT}?wallet_id=${idUserWallet}`,
        "Failed to load the month history",
      ),
    enabled: Boolean(idUserWallet),
  });
  // Stable empty array while loading, so memoized readers don't recompute every render
  const snapshots = useMemo(() => query.data ?? [], [query.data]);

  return {
    snapshots,
    isLoading: query.isLoading,
    error: query.error?.message ?? null,
  };
}

/** Builds the row of the current month, or null while the wallet or the month is missing. */
function toPayload({ walletId, today, month, ...records }: MonthSnapshotSyncInput) {
  if (!walletId || !month) return null;

  const monthKey = toMonthKey(month.month);
  const totals = sumMonthTotals({ monthKey, today, ...records });
  const payload: MonthSnapshotPayload = {
    id_user_wallet: walletId,
    dt_month: monthKey,
    vl_receivables: totals.receivables.total,
    nr_receivables: totals.receivables.count,
    vl_expenses: totals.expenses.total,
    nr_expenses: totals.expenses.count,
    vl_card: totals.card.total,
    nr_card: totals.card.count,
    vl_extra: totals.extra.total,
    nr_extra: totals.extra.count,
    vl_closing: month.closing,
    vl_lowest: month.lowest.value,
    dt_lowest: toDateKey(month.lowest.date),
  };
  return payload;
}

/**
 * Keeps the current month of the history up to date: saves it whenever its values change.
 * Waits until every cash-flow list in use has loaded, so a list still on its way (or one that
 * failed) is never saved as zero. Once the month ends, the page saves the new month instead
 * and the old row stays as it was.
 */
function useMonthSnapshotSync(input: MonthSnapshotSyncInput): void {
  const queryClient = useQueryClient();
  const fetching = useIsFetching({ queryKey: cashFlowKeys.all });
  const lastSaved = useRef<string | null>(null);
  const { mutate } = useCashFlowMutation<MonthSnapshotPayload, MonthSnapshotRecord>({
    url: ENDPOINT,
    method: "PUT",
    errorMessage: "Failed to save the month history",
    invalidate: [cashFlowKeys.monthSnapshots.all],
  });

  // Compared as text: the input is a new object on every render, the values rarely change
  const payload = toPayload(input);
  const signature = payload ? JSON.stringify(payload) : null;

  useEffect(() => {
    if (!signature || fetching > 0 || signature === lastSaved.current) return;

    const lists = queryClient.getQueryCache().findAll({
      queryKey: cashFlowKeys.all,
      type: "active",
    });
    if (lists.length === 0 || lists.some((q) => q.state.status !== "success")) return;

    lastSaved.current = signature;
    mutate(JSON.parse(signature) as MonthSnapshotPayload, {
      // Try again on the next change
      onError: () => {
        lastSaved.current = null;
      },
    });
  }, [signature, fetching, queryClient, mutate]);
}

// Re-export types
export type {
  MonthSnapshotRecord,
  MonthSnapshotPayload,
  MonthSnapshotSyncInput,
  UseMonthSnapshotListResult,
} from "./types";

// Internal exports
export { useMonthSnapshotList, useMonthSnapshotSync };
