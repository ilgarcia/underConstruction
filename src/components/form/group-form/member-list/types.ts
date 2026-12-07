import type { GroupMemberRecord } from "@/hooks/groups/types";

export interface MemberListProps {
  members: GroupMemberRecord[];
  /** "Pode editar": can remove other people (never the creator). */
  canEdit: boolean;
}
