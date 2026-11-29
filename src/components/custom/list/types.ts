import { ReactNode } from "react";

export interface ListColumn<T> {
  header: string;
  render: (item: T) => ReactNode;
  className?: string;
}

export interface CustomListProps<T> {
  title: string;
  items: T[];
  idKey: keyof T;
  columns: ListColumn<T>[];
  isLoading?: boolean;
  emptyMessage?: string;
  onDeleteBatch?: (ids: string[]) => Promise<void>;
  onUndo?: (items: T[]) => Promise<void>;
  showConfirmation?: boolean;
  enableUndo?: boolean;
  onRowClick?: (item: T) => void;
  onEdit?: (item: T) => void;
  /** Extra controls shown in the row's action cell, before the edit button. */
  rowActions?: (item: T) => ReactNode;
  /** Dims a row's data cells (the action cell stays readable). */
  isRowMuted?: (item: T) => boolean;
  highlightedId?: string;
  pageSize?: number;
  className?: string;
}
