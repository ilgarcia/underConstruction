import { useCallback, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { requestJson } from "@/lib/api-client";
import { cashFlowKeys } from "@/lib/query-keys";
import { getPendingRecurring, getUpcomingInvoices, isInvoiceClosed } from "@/helpers/invoice";
import { useCashFlowList, useCashFlowMutation } from "@/hooks/cash-flow";
import type { CreditCardRecord } from "@/hooks/credit-card/types";
import type { CreditCardBalanceRecord } from "@/hooks/credit-card-balance/types";
import type {
  CreditCardInvoiceRecord,
  CreditCardInvoicePayload,
  InvoiceRow,
  UseCardInvoiceScheduleResult,
  UseCreditCardInvoicesResult,
} from "./types";

const ENDPOINT = "/api/cash-flow/credit-card-invoice";

function useCreditCardInvoices(idUserWallet: string | undefined): UseCreditCardInvoicesResult {
  const query = useQuery({
    queryKey: cashFlowKeys.invoices.list(idUserWallet ?? ""),
    queryFn: () =>
      requestJson<CreditCardInvoiceRecord[]>(
        `${ENDPOINT}?id_user_wallet=${idUserWallet}`,
        "Failed to load invoices",
      ),
    enabled: Boolean(idUserWallet),
  });
  const invoices = useMemo(() => query.data ?? [], [query.data]);

  const mutation = useCashFlowMutation<CreditCardInvoicePayload, CreditCardInvoiceRecord>({
    url: ENDPOINT,
    method: "PUT",
    errorMessage: "Failed to save invoice",
    // Replace the month's row in place so every reader updates at once
    onSuccess: (saved, _payload, queryClient) => {
      queryClient.setQueriesData<CreditCardInvoiceRecord[]>(
        { queryKey: cashFlowKeys.invoices.all },
        (current) =>
          current && [
            ...current.filter((i) => i.id_credit_card_invoice !== saved.id_credit_card_invoice),
            saved,
          ],
      );
    },
  });

  const getInvoiceAmount = useCallback(
    (idCreditCard: string, monthKey: string) => {
      const invoice = invoices.find(
        (i) => i.id_credit_card === idCreditCard && i.dt_month === monthKey,
      );
      return invoice ? Number(invoice.vl_amount) : 0;
    },
    [invoices],
  );

  return {
    invoices,
    isLoading: query.isLoading,
    error: query.error?.message ?? null,
    getInvoiceAmount,
    saveInvoice: mutation.mutateAsync,
  };
}

/** Recurring charges of every card in the wallet, refetched after a card's charges change. */
function useCardCharges(idUserWallet: string | undefined): CreditCardBalanceRecord[] {
  const { items } = useCashFlowList<CreditCardBalanceRecord>(
    cashFlowKeys.cardCharges.byWallet(idUserWallet ?? ""),
    idUserWallet ? `/api/cash-flow/credit-card-balance?id_user_wallet=${idUserWallet}` : null,
    "Failed to load card charges",
  );

  return items;
}

/**
 * Builds the invoice schedule of any card from lists already loaded (one wallet or the sum
 * of a group's wallets).
 */
function useInvoiceScheduleFrom(
  invoices: CreditCardInvoiceRecord[],
  charges: CreditCardBalanceRecord[],
): UseCardInvoiceScheduleResult["getSchedule"] {
  const [today] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), now.getDate());
  });

  return useCallback(
    (card: CreditCardRecord, count: number): InvoiceRow[] => {
      const cardCharges = charges.filter((c) => c.id_credit_card === card.id_credit_card);

      return getUpcomingInvoices(card.vl_day, today, count).map(({ monthKey, dueDate }) => {
        const invoice = invoices.find(
          (i) => i.id_credit_card === card.id_credit_card && i.dt_month === monthKey,
        );
        const launched = invoice ? Number(invoice.vl_amount) : 0;
        // Charges whose day already passed are already in the launched amount
        const recurring = getPendingRecurring(
          cardCharges,
          monthKey,
          card.dt_day_closing,
          card.vl_day,
          today,
        );
        const closed = isInvoiceClosed(monthKey, card.dt_day_closing, card.vl_day, today);
        return { monthKey, dueDate, launched, recurring, total: launched + recurring, closed };
      });
    },
    [charges, invoices, today],
  );
}

function useCardInvoiceSchedule(idUserWallet: string | undefined): UseCardInvoiceScheduleResult {
  const { invoices, saveInvoice } = useCreditCardInvoices(idUserWallet);
  const charges = useCardCharges(idUserWallet);
  const getSchedule = useInvoiceScheduleFrom(invoices, charges);

  return { getSchedule, saveInvoice };
}

export type {
  InvoiceRow,
  UseCardInvoiceScheduleResult,
  CreditCardInvoiceRecord,
  CreditCardInvoicePayload,
  UseCreditCardInvoicesResult,
} from "./types";

export {
  useCreditCardInvoices,
  useCardCharges,
  useInvoiceScheduleFrom,
  useCardInvoiceSchedule,
};
