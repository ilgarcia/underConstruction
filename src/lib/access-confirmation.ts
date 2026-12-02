import { supabaseAdmin } from "@/lib/supabase";
import { hashConfirmToken, isConfirmTokenShape } from "@/lib/access-token";
import type { AccessStatus } from "@/helpers/access";

/** What a confirmation link points to. */
type InviteLookup =
  | { state: "valid"; ds_email: string; id_allowed_user: string }
  | { state: "invalid" | "expired" };

interface InviteRow {
  id_allowed_user: string;
  ds_email: string;
  ds_invite_status: AccessStatus;
  dt_confirm_expires: string | null;
}

/**
 * Finds the pending access a token belongs to. Read only: opening the page never
 * confirms anything, so link scanners in mail clients cannot activate an account.
 */
async function findInviteByToken(token: unknown): Promise<InviteLookup> {
  if (!isConfirmTokenShape(token)) return { state: "invalid" };

  const { data, error } = await supabaseAdmin
    .from("tbl_allowed_users")
    .select("id_allowed_user, ds_email, ds_invite_status, dt_confirm_expires")
    .eq("ds_confirm_token_hash", hashConfirmToken(token))
    .maybeSingle<InviteRow>();

  if (error || !data || data.ds_invite_status !== "pending") return { state: "invalid" };
  if (!data.dt_confirm_expires || new Date(data.dt_confirm_expires) <= new Date()) {
    return { state: "expired" };
  }
  return { state: "valid", ds_email: data.ds_email, id_allowed_user: data.id_allowed_user };
}

/**
 * Activates the account of a valid token: status becomes "accepted" and the token is
 * erased, so the link works only once. The update re-checks "pending" to avoid a race
 * with an admin removing the access at the same moment.
 */
async function confirmAccessByToken(token: unknown): Promise<InviteLookup> {
  const invite = await findInviteByToken(token);
  if (invite.state !== "valid") return invite;

  const { data, error } = await supabaseAdmin
    .from("tbl_allowed_users")
    .update({
      ds_invite_status: "accepted",
      ds_confirm_token_hash: null,
      dt_confirm_expires: null,
      dt_confirmed: new Date().toISOString(),
    })
    .eq("id_allowed_user", invite.id_allowed_user)
    .eq("ds_invite_status", "pending")
    .select("id_allowed_user")
    .maybeSingle();

  if (error || !data) return { state: "invalid" };
  return invite;
}

export type { InviteLookup };
export { findInviteByToken, confirmAccessByToken };
