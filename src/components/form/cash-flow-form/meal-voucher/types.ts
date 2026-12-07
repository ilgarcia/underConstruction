import type { MealVoucherSummary } from "@/helpers/meal-voucher";
import type { MealVoucherRecord } from "@/hooks";

export interface MealVoucherProps {
  walletId: string | undefined;
  mealVoucher: MealVoucherRecord | null;
  summary: MealVoucherSummary;
  isLoading: boolean;
  /** Someone else's voucher with "Só visualizar": shown, not changed. */
  readOnly?: boolean;
}
