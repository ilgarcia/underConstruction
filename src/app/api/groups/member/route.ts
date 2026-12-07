import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";
import { getRequiredSession } from "@/lib/api-auth";
import { getUserAccess } from "@/lib/access";
import { requireGroupMember } from "@/lib/group-access";
import { issueGroupInvite } from "@/lib/group-invite";
import { loadGroupDetail } from "@/lib/group-members";
import { groupMemberCreateSchema, type GroupMemberStatus } from "@/helpers/groups";
import type { GroupMemberInviteResult } from "@/hooks/groups/types";

interface MemberRow {
  id_group_member: string;
  id_group: string;
  id_user: string;
  ds_status: GroupMemberStatus;
}

function errorResponse(message: string, status: number) {
  return NextResponse.json({ error: message }, { status });
}

/**
 * POST /api/groups/member
 * Invites someone with an account to a group. Any active member can invite.
 * Body: { id_group: string; ds_email: string; ds_permission: "edit" | "view" }
 * Inviting a pending person again updates the permission and sends a new link.
 */
async function POST(request: Request) {
  const { session, response } = await getRequiredSession();
  if (response) return response;
  const selfId = session.user.id_user;

  const parsed = groupMemberCreateSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return errorResponse(parsed.error.issues[0]?.message ?? "Dados inválidos.", 400);
  }
  const { id_group, ds_email, ds_permission } = parsed.data;

  const access = await requireGroupMember(selfId, id_group);
  if (access.response) return access.response;

  const invited = await getUserAccess(ds_email);
  if (!invited) {
    return errorResponse(
      `Não encontramos uma conta do Peach Organizer com o e-mail ${ds_email}.`,
      404,
    );
  }

  const { data: existing, error: findError } = await supabaseAdmin
    .from("tbl_group_members")
    .select("id_group_member, ds_status")
    .eq("id_group", id_group)
    .eq("id_user", invited.id_user)
    .maybeSingle<{ id_group_member: string; ds_status: GroupMemberStatus }>();

  if (findError) return errorResponse(`Falha ao verificar o grupo: ${findError.message}`, 500);
  if (existing?.ds_status === "accepted") {
    return errorResponse("Essa pessoa já está no grupo.", 409);
  }

  const { data: saved, error } = await supabaseAdmin
    .from("tbl_group_members")
    .upsert(
      {
        id_group,
        id_user: invited.id_user,
        ds_permission,
        ds_status: "pending",
        id_invited_by: selfId,
      },
      { onConflict: "id_group,id_user" },
    )
    .select("id_group_member")
    .single<{ id_group_member: string }>();

  if (error) return errorResponse(`Falha ao salvar o convite: ${error.message}`, 500);

  try {
    const detail = await loadGroupDetail(id_group, selfId);
    const member = detail?.members.find((m) => m.id_group_member === saved.id_group_member);
    if (!detail || !member) return errorResponse("Convite não encontrado.", 404);

    const outcome = await issueGroupInvite({
      id_group_member: saved.id_group_member,
      ds_email,
      ds_group_name: detail.ds_name,
      ds_permission,
      invitedBy: session.user.name ?? session.user.email ?? "Alguém",
    });

    const body: GroupMemberInviteResult = { member, ds_email, ...outcome };
    return NextResponse.json(body, { status: 201 });
  } catch (err) {
    return errorResponse(err instanceof Error ? err.message : "Falha ao convidar.", 500);
  }
}

/**
 * DELETE /api/groups/member?id=
 * Removes a person (or a pending invite) from a group. Anyone can leave a group; removing
 * someone else needs "Pode editar". The creator is never removed: they delete the group.
 */
async function DELETE(request: Request) {
  const { session, response } = await getRequiredSession();
  if (response) return response;
  const selfId = session.user.id_user;

  const id_group_member = new URL(request.url).searchParams.get("id");
  if (!id_group_member) return errorResponse("Parâmetro id obrigatório.", 400);

  const { data: row, error: findError } = await supabaseAdmin
    .from("tbl_group_members")
    .select("id_group_member, id_group, id_user, ds_status")
    .eq("id_group_member", id_group_member)
    .maybeSingle<MemberRow>();

  if (findError) return errorResponse(`Falha ao carregar a pessoa: ${findError.message}`, 500);
  if (!row) return errorResponse("Pessoa não encontrada no grupo.", 404);

  const isSelf = row.id_user === selfId;
  // Declining one's own pending invite needs no active membership
  if (!(isSelf && row.ds_status === "pending")) {
    const access = await requireGroupMember(selfId, row.id_group, { needEdit: !isSelf });
    if (access.response) return access.response;
  }

  const { data: group, error: groupError } = await supabaseAdmin
    .from("tbl_groups")
    .select("id_creator_user")
    .eq("id_group", row.id_group)
    .maybeSingle<{ id_creator_user: string }>();

  if (groupError) return errorResponse(`Falha ao carregar o grupo: ${groupError.message}`, 500);
  if (group?.id_creator_user === row.id_user) {
    return errorResponse("Quem criou o grupo não sai dele. Exclua o grupo, se quiser.", 400);
  }

  const { error } = await supabaseAdmin
    .from("tbl_group_members")
    .delete()
    .eq("id_group_member", id_group_member);

  if (error) return errorResponse(`Falha ao remover a pessoa: ${error.message}`, 500);
  return NextResponse.json({ id_group_member, id_group: row.id_group });
}

export { POST, DELETE };
