import type { AccessRecord } from "@/hooks";

export interface AccessListProps {
  items: AccessRecord[];
  isLoading: boolean;
  error: string | null;
}
