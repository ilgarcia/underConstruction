import { createElement } from "react";
import { GroupInviteEmail } from "@/emails/group-invite";
import { LOGO_CID_SRC, logoAttachment } from "@/emails/assets";
import { PERMISSION_LABELS, type GroupPermission } from "@/helpers/groups";
import { getAppUrl } from "@/lib/access-invite";
import {
  CONFIRM_TOKEN_TTL_DAYS,
  createConfirmToken,
  hashConfirmToken,
  isConfirmTokenShape,
} from "@/lib/access-token";
import { sendEmail } from "@/lib/email";
import { supabaseAdmin } from "@/lib/supabase";

interface IssueGroupInviteParams {
  id_group_member: string;
  ds_email: string;
  ds_group_name: string;
  ds_permission: GroupPermission;
  /** Name (or e-mail) of who invited, shown in the e-mail. */
  invitedBy: string;
}

interface IssueGroupInviteResult {
  email_sent: boolean;
  /** Why the e-mail did not go out, for the toast. */
  email_error: string | null;
}

/** What a group invite link points to. */
type GroupInviteLookup =
  | {
      state: "valid";
      id_group_member: string;
      id_group: string;
      id_user: string;
      ds_group_name: string;
    }
  | { state: "invalid" | "expired" };

const INVITE_COLUMNS =
  "id_group_member, id_group, id_user, ds_status, dt_confirm_expires, tbl_groups(ds_name)";

interface GroupInviteRow {
  id_group_member: string;
  id_group: string;
  id_user: string;
  ds_status: string;
  dt_confirm_expires: string | null;
  tbl_groups: { ds_name: string } | null;
}

/**
 * Creates a new link for a pending member and e-mails it.
 * A new link replaces the previous one, so only the latest e-mail works.
 */
async function issueGroupInvite({
  id_group_member,
  ds_email,
  ds_group_name,
  ds_permission,
  invitedBy,
}: IssueGroupInviteParams): Promise<IssueGroupInviteResult> {
  const { token, hash, expiresAt } = createConfirmToken();

  const { error } = await supabaseAdmin
    .from("tbl_group_members")
    .update({
      ds_confirm_token_hash: hash,
      dt_confirm_expires: expiresAt.toISOString(),
      dt_invite_sent: new Date().toISOString(),
    })
    .eq("id_group_member", id_group_member);

  if (error) return { email_sent: false, email_error: `Falha ao gerar o link: ${error.message}` };

  const confirmUrl = `${getAppUrl()}/groups/invite?token=${encodeURIComponent(token)}`;

  const result = await sendEmail({
    to: ds_email,
    subject: `Convite para o grupo ${ds_group_name} no Peach Organizer`,
    template: createElement(GroupInviteEmail, {
      confirmUrl,
      logoSrc: LOGO_CID_SRC,
      groupName: ds_group_name,
      permissionLabel: PERMISSION_LABELS[ds_permission],
      invitedBy,
      expiresInDays: CONFIRM_TOKEN_TTL_DAYS,
    }),
    attachments: [logoAttachment],
  });

  if (!result.ok) {
    console.error(`Falha ao enviar o convite de grupo para ${ds_email}:`, result.error);
    return { email_sent: false, email_error: result.error };
  }
  return { email_sent: true, email_error: null };
}

/**
 * Finds the pending member a token belongs to. Read only: opening the page never
 * accepts anything, so link scanners in mail clients cannot join a group.
 */
async function findGroupInviteByToken(token: unknown): Promise<GroupInviteLookup> {
  if (!isConfirmTokenShape(token)) return { state: "invalid" };

  const { data, error } = await supabaseAdmin
    .from("tbl_group_members")
    .select(INVITE_COLUMNS)
    .eq("ds_confirm_token_hash", hashConfirmToken(token))
    .maybeSingle<GroupInviteRow>();

  if (error || !data || data.ds_status !== "pending" || !data.tbl_groups) {
    return { state: "invalid" };
  }
  if (!data.dt_confirm_expires || new Date(data.dt_confirm_expires) <= new Date()) {
    return { state: "expired" };
  }
  return {
    state: "valid",
    id_group_member: data.id_group_member,
    id_group: data.id_group,
    id_user: data.id_user,
    ds_group_name: data.tbl_groups.ds_name,
  };
}

/**
 * Activates the membership of a valid token, only for the person it was sent to.
 * The token is erased, so the link works once. The update re-checks "pending" to avoid
 * a race with someone removing the invite at the same moment.
 */
async function acceptGroupInviteByToken(
  token: unknown,
  id_user: string,
): Promise<GroupInviteLookup | { state: "wrong_user" }> {
  const invite = await findGroupInviteByToken(token);
  if (invite.state !== "valid") return invite;
  if (invite.id_user !== id_user) return { state: "wrong_user" };

  const { data, error } = await supabaseAdmin
    .from("tbl_group_members")
    .update({
      ds_status: "accepted",
      ds_confirm_token_hash: null,
      dt_confirm_expires: null,
      dt_confirmed: new Date().toISOString(),
    })
    .eq("id_group_member", invite.id_group_member)
    .eq("ds_status", "pending")
    .select("id_group_member")
    .maybeSingle();

  if (error || !data) return { state: "invalid" };
  return invite;
}

export type { IssueGroupInviteParams, IssueGroupInviteResult, GroupInviteLookup };
export { issueGroupInvite, findGroupInviteByToken, acceptGroupInviteByToken };
