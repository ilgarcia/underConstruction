import type { GroupSummary } from "@/hooks/groups/types";

export interface GroupListProps {
  groups: GroupSummary[];
  isLoading: boolean;
  error: string | null;
}
