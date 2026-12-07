import { useCallback, useMemo } from "react";
import { useQueries, useQuery, type QueryKey, type UseQueryResult } from "@tanstack/react-query";
import { requestJson } from "@/lib/api-client";
import { cashFlowKeys } from "@/lib/query-keys";
import { useUserStore } from "@/store/user-store";
import { useCashFlowViewStore } from "@/store/cash-flow-view-store";
import { useWalletInit } from "@/hooks/wallet";
import type { WalletRecord } from "@/hooks/wallet/types";
import type { ReceivableRecord } from "@/hooks/receivables/types";
import type { ExpensesRecord } from "@/hooks/expenses/types";
import type { ExtraExpenseRecord } from "@/hooks/extra-expenses/types";
import type { CreditCardRecord } from "@/hooks/credit-card/types";
import type { CreditCardInvoiceRecord } from "@/hooks/credit-card-invoice/types";
import type { CreditCardBalanceRecord } from "@/hooks/credit-card-balance/types";
import type { ExpensePaymentRecord } from "@/hooks/expense-payment/types";
import type { ReceivablePaymentRecord } from "@/hooks/receivable-payment/types";
import type {
  CashFlowView,
  CashFlowViewGroup,
  CashFlowViewOptions,
  CashFlowViewSelection,
  UseCashFlowViewDataResult,
  UseCashFlowViewOptionsResult,
  UseCashFlowWalletsResult,
} from "./types";

const EMPTY_GROUPS: CashFlowViewGroup[] = [];

/** Groups that share the Fluxo de Caixa with the user, with their people and wallets. */
function useCashFlowViewOptions(): UseCashFlowViewOptionsResult {
  const isLoaded = useUserStore((state) => state.isLoaded);

  const query = useQuery({
    queryKey: cashFlowKeys.viewOptions,
    queryFn: () =>
      requestJson<CashFlowViewOptions>(
        "/api/cash-flow/view-options",
        "Falha ao carregar os grupos",
      ),
    enabled: isLoaded,
    // People and permissions change on the group pages: always check again on mount
    staleTime: 0,
  });

  return {
    groups: query.data?.groups ?? EMPTY_GROUPS,
    isLoading: query.isLoading,
    error: query.error?.message ?? null,
  };
}

/**
 * Whose Fluxo de Caixa the page shows: the picker's choice, checked against the groups the
 * user is in now. A group or person that is gone (or lost the module) falls back to "Só eu".
 */
function useCashFlowView(): CashFlowView {
  const chosen = useCashFlowViewStore((state) => state.selection);
  const { wallet, isLoading: isWalletLoading } = useWalletInit();
  const { groups, isLoading: isGroupsLoading } = useCashFlowViewOptions();
  const ownWalletId = wallet?.id_user_wallet ?? null;

  return useMemo<CashFlowView>(() => {
    const self: CashFlowView = {
      selection: { kind: "self" },
      label: "Só eu",
      walletIds: ownWalletId ? [ownWalletId] : [],
      editWalletId: ownWalletId,
      isSelf: true,
      group: null,
      person: null,
      isLoading: isWalletLoading,
    };
    if (chosen.kind === "self") return self;

    const group = groups.find((g) => g.id_group === chosen.id_group);
    if (!group) return isGroupsLoading ? { ...self, isLoading: true } : self;

    if (chosen.kind === "group") {
      return {
        selection: chosen,
        label: `${group.ds_name}: grupo todo`,
        walletIds: group.members.flatMap((m) => (m.id_user_wallet ? [m.id_user_wallet] : [])),
        // The whole group is a sum: changes go through one person at a time
        editWalletId: null,
        isSelf: false,
        group,
        person: null,
        isLoading: false,
      };
    }

    const person = group.members.find((m) => m.id_user === chosen.id_user);
    if (!person || person.is_self) return self;

    return {
      selection: chosen,
      label: `${group.ds_name}: ${person.ds_name}`,
      walletIds: person.id_user_wallet ? [person.id_user_wallet] : [],
      editWalletId: group.can_edit ? person.id_user_wallet : null,
      isSelf: false,
      group,
      person,
      isLoading: false,
    };
  }, [chosen, groups, isGroupsLoading, ownWalletId, isWalletLoading]);
}

/** Changes the picker's choice. */
function useCashFlowViewSelect(): (selection: CashFlowViewSelection) => void {
  return useCashFlowViewStore((state) => state.setSelection);
}

/**
 * Wallet records of the view. The user's own comes from useWalletInit (which creates it);
 * the others are read through the group.
 */
function useCashFlowWallets(walletIds: string[]): UseCashFlowWalletsResult {
  const { wallet: own } = useWalletInit();
  const includesOwn = own !== null && walletIds.includes(own.id_user_wallet);

  const combine = useCallback(
    (results: UseQueryResult<WalletRecord>[]) => ({
      records: results.flatMap((r) => (r.data ? [r.data] : [])),
      isLoading: results.some((r) => r.isLoading),
    }),
    [],
  );

  const others = useQueries({
    queries: walletIds
      .filter((id) => id !== own?.id_user_wallet)
      .map((id) => ({
        queryKey: cashFlowKeys.walletById(id),
        queryFn: () =>
          requestJson<WalletRecord>(
            `/api/cash-flow/wallet?wallet_id=${encodeURIComponent(id)}`,
            "Falha ao carregar a carteira",
          ),
      })),
    combine,
  });

  const wallets = useMemo(
    () => (includesOwn && own ? [own, ...others.records] : others.records),
    [includesOwn, own, others.records],
  );

  return {
    wallets,
    totalBalance: wallets.reduce((sum, w) => sum + Number(w.vl_balance), 0),
    isLoading: others.isLoading,
  };
}

/** One list read from every wallet and joined, with the same cache entries as the panels. */
function useJoinedList<T>(
  walletIds: string[],
  keyOf: (walletId: string) => QueryKey,
  urlOf: (walletId: string) => string,
  errorMessage: string,
): T[] {
  // Stable while no query result changes, so memoized readers don't recompute every render
  const combine = useCallback(
    (results: UseQueryResult<T[]>[]) => results.flatMap((r) => r.data ?? []),
    [],
  );

  return useQueries({
    queries: walletIds.map((id) => ({
      queryKey: keyOf(id),
      queryFn: () => requestJson<T[]>(urlOf(id), errorMessage),
    })),
    combine,
  });
}

/** Every list the projection reads, joined over the view's wallets. */
function useCashFlowViewData(walletIds: string[]): UseCashFlowViewDataResult {
  const receivables = useJoinedList<ReceivableRecord>(
    walletIds,
    cashFlowKeys.receivables.list,
    (id) => `/api/cash-flow/receivable?wallet_id=${id}`,
    "Failed to load receivables",
  );
  const expenses = useJoinedList<ExpensesRecord>(
    walletIds,
    cashFlowKeys.expenses.list,
    (id) => `/api/cash-flow/expenses?wallet_id=${id}`,
    "Failed to load expenses",
  );
  const extraExpenses = useJoinedList<ExtraExpenseRecord>(
    walletIds,
    cashFlowKeys.extraExpenses.list,
    (id) => `/api/cash-flow/extra-expense?wallet_id=${id}`,
    "Failed to load extra expenses",
  );
  const creditCards = useJoinedList<CreditCardRecord>(
    walletIds,
    cashFlowKeys.creditCards.list,
    (id) => `/api/cash-flow/credit-card?id_user_wallet=${id}`,
    "Failed to load credit cards",
  );
  const invoices = useJoinedList<CreditCardInvoiceRecord>(
    walletIds,
    cashFlowKeys.invoices.list,
    (id) => `/api/cash-flow/credit-card-invoice?id_user_wallet=${id}`,
    "Failed to load invoices",
  );
  const creditCardBalances = useJoinedList<CreditCardBalanceRecord>(
    walletIds,
    cashFlowKeys.cardCharges.byWallet,
    (id) => `/api/cash-flow/credit-card-balance?id_user_wallet=${id}`,
    "Failed to load card charges",
  );
  const expensePayments = useJoinedList<ExpensePaymentRecord>(
    walletIds,
    cashFlowKeys.expensePayments.list,
    (id) => `/api/cash-flow/expense-payment?wallet_id=${id}`,
    "Failed to load expense payments",
  );
  const receivablePayments = useJoinedList<ReceivablePaymentRecord>(
    walletIds,
    cashFlowKeys.receivablePayments.list,
    (id) => `/api/cash-flow/receivable-payment?wallet_id=${id}`,
    "Failed to load receivable payments",
  );

  return {
    receivables,
    expenses,
    extraExpenses,
    creditCards,
    invoices,
    creditCardBalances,
    expensePayments,
    receivablePayments,
  };
}

// Re-export types
export type {
  CashFlowViewPerson,
  CashFlowViewGroup,
  CashFlowViewOptions,
  CashFlowViewSelection,
  CashFlowView,
  UseCashFlowViewOptionsResult,
  UseCashFlowWalletsResult,
  UseCashFlowViewDataResult,
} from "./types";

// Internal exports
export {
  useCashFlowViewOptions,
  useCashFlowView,
  useCashFlowViewSelect,
  useCashFlowWallets,
  useCashFlowViewData,
};
