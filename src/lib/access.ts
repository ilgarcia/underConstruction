import { supabaseAdmin } from "@/lib/supabase";
import { isAccessRole, normalizeEmail, type AccessRole } from "@/helpers/access";

interface UserAccess {
  id_user: string;
  ds_role: AccessRole;
}

/**
 * Reads the access of an e-mail straight from the database.
 * Returns null when the e-mail is not on the allow list with status "accepted",
 * or has no user record yet.
 */
async function getUserAccess(email: string | null | undefined): Promise<UserAccess | null> {
  if (!email) return null;
  const ds_email = normalizeEmail(email);

  const { data: allowed, error: allowedError } = await supabaseAdmin
    .from("tbl_allowed_users")
    .select("ds_invite_status")
    .eq("ds_email", ds_email)
    .maybeSingle();

  if (allowedError || allowed?.ds_invite_status !== "accepted") return null;

  const { data: user, error: userError } = await supabaseAdmin
    .from("tbl_users")
    .select("id_user, ds_role")
    .eq("ds_email", ds_email)
    .maybeSingle();

  if (userError || !user || !isAccessRole(user.ds_role)) return null;

  return { id_user: user.id_user, ds_role: user.ds_role };
}

export type { UserAccess };
export { getUserAccess };
