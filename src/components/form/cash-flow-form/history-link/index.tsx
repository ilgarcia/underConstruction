"use client";

import Link from "next/link";
import { HistoryIcon } from "lucide-react";
import { useMonthSnapshotList } from "@/hooks";
import { toMonthKey } from "@/helpers/month";
import { Button } from "@/components/ui/button";
import type { HistoryLinkProps } from "./types";

/** Closed months needed before the history is worth opening (fewer show no trend). */
const MIN_CLOSED_MONTHS = 3;

/** Link to the month history, shown once it has enough closed months. */
export function HistoryLink({ walletId }: HistoryLinkProps) {
  const { snapshots } = useMonthSnapshotList(walletId);
  const currentMonth = toMonthKey(new Date());
  const closed = snapshots.filter((s) => s.dt_month < currentMonth).length;

  if (closed < MIN_CLOSED_MONTHS) return null;

  return (
    <div className="mt-6 flex justify-end">
      <Button variant="outline" asChild>
        <Link href="/cash-flow/history">
          <HistoryIcon />
          Ver histórico · {closed} meses fechados
        </Link>
      </Button>
    </div>
  );
}
