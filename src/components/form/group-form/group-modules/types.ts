import type { GroupDetail } from "@/hooks/groups/types";

export interface GroupModulesProps {
  group: GroupDetail;
  /** "Só visualizar" sees the modules but cannot change them. */
  canEdit: boolean;
}
