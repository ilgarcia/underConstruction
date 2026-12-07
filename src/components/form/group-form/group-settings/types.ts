import type { GroupDetail } from "@/hooks/groups/types";

export interface GroupSettingsProps {
  group: GroupDetail;
  /** "Pode editar" can rename the group. */
  canEdit: boolean;
}
