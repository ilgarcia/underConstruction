import type { AccessCreateData, AccessRole, AccessStatus, AccessUpdateData } from "@/helpers/access";

/** One row of the access list: an allowed e-mail and the level of its user. */
interface AccessRecord {
  id_allowed_user: string;
  ds_email: string;
  ds_invite_status: AccessStatus;
  ds_role: AccessRole;
  /** Name from the Google account, filled on the first login. */
  ds_name: string | null;
  dt_created: string;
  /** The person looking at the list. */
  is_self: boolean;
  /** Nobody can change this row on screen: it is the viewer's own, or a Proprietário. */
  is_locked: boolean;
}

/** Outcome of sending the confirmation e-mail. */
interface AccessInviteResult {
  id_allowed_user: string;
  email_sent: boolean;
  /** Why the e-mail did not go out (missing config, Resend error...). */
  email_error: string | null;
}

/** POST /api/admin/access: the new row plus whether its confirmation e-mail went out. */
interface AccessCreateResult extends AccessRecord, Omit<AccessInviteResult, "id_allowed_user"> {}

interface UseAccessListResult {
  items: AccessRecord[];
  isLoading: boolean;
  error: string | null;
}

interface UseAccessCreateResult {
  createAccess: (params: AccessCreateData) => Promise<AccessCreateResult>;
  isCreating: boolean;
}

interface UseAccessUpdateResult {
  updateAccess: (params: AccessUpdateData) => Promise<AccessRecord>;
  /** id_allowed_user of the row being saved, to show its spinner. */
  pendingId: string | null;
}

interface UseAccessResendInviteResult {
  resendInvite: (id_allowed_user: string) => Promise<AccessInviteResult>;
  pendingId: string | null;
}

interface UseAccessDeleteResult {
  deleteAccess: (id_allowed_user: string) => Promise<void>;
  pendingId: string | null;
}

export type {
  AccessRecord,
  AccessInviteResult,
  AccessCreateResult,
  UseAccessResendInviteResult,
  UseAccessListResult,
  UseAccessCreateResult,
  UseAccessUpdateResult,
  UseAccessDeleteResult,
};
