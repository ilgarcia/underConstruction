import type {
  GroupCreateData,
  GroupInviteData,
  GroupMemberStatus,
  GroupModuleKey,
  GroupPermission,
  GroupUpdateData,
} from "@/helpers/groups";

/** One person of a group, as the group screen shows them. */
interface GroupMemberRecord {
  id_group_member: string;
  id_group: string;
  id_user: string;
  ds_email: string;
  /** Name from the Google account (null before the first login). */
  ds_name: string | null;
  ds_permission: GroupPermission;
  ds_status: GroupMemberStatus;
  /** The person looking at the screen. */
  is_self: boolean;
  /** Who created the group: never removed and always "Pode editar". */
  is_creator: boolean;
}

/** A group in the list of /groups. */
interface GroupSummary {
  id_group: string;
  ds_name: string;
  ds_modules: GroupModuleKey[];
  /** Names (or e-mails) of the active people, the viewer first as "Você". */
  member_names: string[];
  /** People still waiting to confirm the e-mail. */
  pending_count: number;
  /** Name (or e-mail) of who created the group. */
  creator_name: string;
  /** The viewer created the group. */
  is_creator: boolean;
  /** The viewer's permission in the group. */
  ds_permission: GroupPermission;
}

/** An invite the viewer has not confirmed yet. */
interface GroupPendingInvite {
  id_group_member: string;
  id_group: string;
  ds_group_name: string;
  /** Name (or e-mail) of who invited, when known. */
  invited_by: string | null;
}

/** GET /api/groups/group */
interface GroupListResponse {
  groups: GroupSummary[];
  invites: GroupPendingInvite[];
}

/** GET /api/groups/group/[id] */
interface GroupDetail extends GroupSummary {
  members: GroupMemberRecord[];
}

/** Outcome of e-mailing one invite. */
interface GroupInviteOutcome {
  ds_email: string;
  email_sent: boolean;
  /** Why the e-mail did not go out (missing config, Resend error...). */
  email_error: string | null;
}

/** POST /api/groups/group */
interface GroupCreateResult {
  group: GroupDetail;
  invites: GroupInviteOutcome[];
}

/** POST /api/groups/member and POST /api/groups/member/invite */
interface GroupMemberInviteResult extends GroupInviteOutcome {
  member: GroupMemberRecord;
}

/** GET /api/groups/email-check */
interface GroupEmailCheckResult {
  ds_email: string;
  exists: boolean;
}

interface UseGroupListResult {
  groups: GroupSummary[];
  invites: GroupPendingInvite[];
  isLoading: boolean;
  error: string | null;
}

interface UseGroupDetailResult {
  group: GroupDetail | null;
  isLoading: boolean;
  error: string | null;
}

interface UseGroupCreateResult {
  createGroup: (params: GroupCreateData) => Promise<GroupCreateResult>;
  isCreating: boolean;
}

interface UseGroupUpdateResult {
  updateGroup: (id_group: string, params: GroupUpdateData) => Promise<GroupDetail>;
  isUpdating: boolean;
}

interface UseGroupDeleteResult {
  deleteGroup: (id_group: string) => Promise<void>;
  isDeleting: boolean;
}

interface UseGroupEmailCheckResult {
  /** Asks the server whether the e-mail has an active account. */
  checkEmail: (ds_email: string) => Promise<GroupEmailCheckResult>;
  isChecking: boolean;
}

interface UseGroupMemberInviteResult {
  inviteMember: (id_group: string, params: GroupInviteData) => Promise<GroupMemberInviteResult>;
  isInviting: boolean;
}

interface UseGroupMemberResendResult {
  resendInvite: (member: GroupMemberRecord) => Promise<GroupMemberInviteResult>;
  /** id_group_member being resent, to show its spinner. */
  pendingId: string | null;
}

interface UseGroupMemberRemoveResult {
  removeMember: (member: GroupMemberRecord) => Promise<void>;
  /** id_group_member being removed. */
  pendingId: string | null;
}

export type {
  GroupMemberRecord,
  GroupSummary,
  GroupPendingInvite,
  GroupListResponse,
  GroupDetail,
  GroupInviteOutcome,
  GroupCreateResult,
  GroupMemberInviteResult,
  GroupEmailCheckResult,
  UseGroupListResult,
  UseGroupDetailResult,
  UseGroupCreateResult,
  UseGroupUpdateResult,
  UseGroupDeleteResult,
  UseGroupEmailCheckResult,
  UseGroupMemberInviteResult,
  UseGroupMemberResendResult,
  UseGroupMemberRemoveResult,
};
