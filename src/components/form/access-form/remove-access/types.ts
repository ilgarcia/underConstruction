import type { AccessRecord } from "@/hooks";

export interface RemoveAccessProps {
  /** The row to remove access from; null keeps the dialog closed. */
  item: AccessRecord | null;
  isRemoving: boolean;
  onConfirm: (item: AccessRecord) => void;
  onCancel: () => void;
}
