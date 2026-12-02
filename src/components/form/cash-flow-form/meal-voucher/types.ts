import type { MealVoucherSummary } from "@/helpers/meal-voucher";
import type { MealVoucherRecord } from "@/hooks";

export interface MealVoucherProps {
  walletId: string | undefined;
  mealVoucher: MealVoucherRecord | null;
  summary: MealVoucherSummary;
  isLoading: boolean;
}
