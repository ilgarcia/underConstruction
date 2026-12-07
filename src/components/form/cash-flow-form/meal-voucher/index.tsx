"use client";

import * as React from "react";
import { toast } from "sonner";
import { formatCurrency } from "@/helpers/currency";
import { AutoSaveInput, DaySelect } from "@/components/custom";
import { useMealVoucherUpdate, type MealVoucherChanges } from "@/hooks";
import { MealVoucherProps } from "./types";

const TILE = "flex flex-col gap-2.5 border border-border bg-card p-4";
const LABEL = "text-xs font-semibold uppercase tracking-wider text-muted-foreground";

const formatDay = (date: Date) =>
  date.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" });

/**
 * MealVoucher - The meal voucher module: balance, monthly credit and how much is left per
 * business day. Same tiles as the month summary, saved field by field.
 */
export function MealVoucher({
  walletId,
  mealVoucher,
  summary,
  isLoading,
  readOnly = false,
}: MealVoucherProps) {
  const { saveMealVoucher } = useMealVoucherUpdate();
  const disabled = !walletId || isLoading || readOnly;
  const day = mealVoucher?.vl_day ?? 1;

  const save = async (changes: MealVoucherChanges) => {
    if (!walletId) return;
    try {
      await saveMealVoucher(walletId, changes);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erro ao salvar o vale-refeição.");
      throw err;
    }
  };

  const { businessDays, daysUntilCredit, nextCredit, perDay, perCalendarDay } = summary;

  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-[repeat(auto-fit,minmax(200px,1fr))]">
      <div className={TILE}>
        <AutoSaveInput
          label="Saldo do VR"
          value={mealVoucher ? Number(mealVoucher.vl_balance) : 0}
          onSave={(value) => save({ vl_balance: Number(value) })}
          disabled={disabled}
        />
      </div>

      <div className={TILE}>
        <AutoSaveInput
          label="Recebe por mês"
          value={mealVoucher ? Number(mealVoucher.vl_amount) : 0}
          onSave={(value) => save({ vl_amount: Number(value) })}
          disabled={disabled}
        />
      </div>

      <div className={TILE}>
        <DaySelect
          label="Dia do crédito"
          value={day}
          disabled={disabled}
          onChange={(vl_day) => {
            save({ vl_day }).catch(() => undefined);
          }}
        />
        <span className="text-xs text-muted-foreground">
          Próximo: {formatDay(nextCredit)} · em {daysUntilCredit}{" "}
          {daysUntilCredit === 1 ? "dia" : "dias"}
        </span>
      </div>

      <div className={TILE}>
        <span className={LABEL}>Por dia útil</span>
        <span className="font-mono text-xl font-bold text-primary">{formatCurrency(perDay)}</span>
        <span className="text-xs text-muted-foreground">
          {businessDays === 0
            ? "Nenhum dia útil até o próximo crédito"
            : `${businessDays} ${businessDays === 1 ? "dia útil" : "dias úteis"} até ${formatDay(nextCredit)}`}
        </span>
        <span className="text-xs text-muted-foreground">
          Por dia corrido:{" "}
          <span className="font-mono text-foreground">{formatCurrency(perCalendarDay)}</span>
        </span>
      </div>
    </div>
  );
}
