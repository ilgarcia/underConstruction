/** The meal voucher of a wallet. Kept apart from the cash-flow projection. */
interface MealVoucherRecord {
  id_meal_voucher: string;
  id_user_wallet: string;
  vl_balance: number;
  /** Amount credited every month. */
  vl_amount: number;
  /** Day of the month the credit arrives. */
  vl_day: number;
  dt_created: string;
  dt_updated: string;
}

type MealVoucherChanges = Partial<Pick<MealVoucherRecord, "vl_balance" | "vl_amount" | "vl_day">>;

interface UseMealVoucherResult {
  /** Null until the user fills something in. */
  mealVoucher: MealVoucherRecord | null;
  isLoading: boolean;
  error: string | null;
}

interface UseMealVoucherUpdateResult {
  isUpdating: boolean;
  saveMealVoucher: (idUserWallet: string, changes: MealVoucherChanges) => Promise<void>;
}

export type {
  MealVoucherRecord,
  MealVoucherChanges,
  UseMealVoucherResult,
  UseMealVoucherUpdateResult,
};
