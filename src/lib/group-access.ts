import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";
import type { GroupMemberStatus, GroupPermission } from "@/helpers/groups";

/** The caller's place in a group. */
interface GroupMembership {
  id_group_member: string;
  id_group: string;
  ds_permission: GroupPermission;
  ds_status: GroupMemberStatus;
  /** Who created the group: can delete it and is never removed. */
  is_creator: boolean;
}

/** What the caller may do in a group, or the response to send back when refused. */
type GroupAccessCheck =
  | { membership: GroupMembership; response: null }
  | { membership: null; response: NextResponse };

function refuse(message: string, status: number): GroupAccessCheck {
  return { membership: null, response: NextResponse.json({ error: message }, { status }) };
}

/**
 * Loads the caller's active membership of a group. A pending invite does not count:
 * the person only sees the group after confirming the e-mail.
 * With needEdit, "Só visualizar" members are refused too.
 */
async function requireGroupMember(
  id_user: string,
  id_group: unknown,
  { needEdit = false }: { needEdit?: boolean } = {},
): Promise<GroupAccessCheck> {
  if (typeof id_group !== "string" || id_group === "") {
    return refuse("Parâmetro id_group inválido.", 400);
  }

  const { data: group, error: groupError } = await supabaseAdmin
    .from("tbl_groups")
    .select("id_creator_user")
    .eq("id_group", id_group)
    .maybeSingle<{ id_creator_user: string }>();

  if (groupError) return refuse(`Falha ao carregar o grupo: ${groupError.message}`, 500);
  if (!group) return refuse("Grupo não encontrado.", 404);

  const { data: member, error } = await supabaseAdmin
    .from("tbl_group_members")
    .select("id_group_member, id_group, ds_permission, ds_status")
    .eq("id_group", id_group)
    .eq("id_user", id_user)
    .maybeSingle<Omit<GroupMembership, "is_creator">>();

  if (error) return refuse(`Falha ao verificar o grupo: ${error.message}`, 500);
  // Same answer as a missing group: nobody learns that a group exists without being in it
  if (!member || member.ds_status !== "accepted") return refuse("Grupo não encontrado.", 404);

  const membership: GroupMembership = {
    ...member,
    is_creator: group.id_creator_user === id_user,
  };
  if (needEdit && membership.ds_permission !== "edit") {
    return refuse("Você só pode visualizar este grupo.", 403);
  }

  return { membership, response: null };
}

export type { GroupMembership, GroupAccessCheck };
export { requireGroupMember };
