import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";
import { getRequiredSession } from "@/lib/api-auth";
import { requireGroupMember } from "@/lib/group-access";
import { loadGroupDetail } from "@/lib/group-members";
import { groupUpdateSchema } from "@/helpers/groups";

/** Context of /api/groups/group/[id]. */
interface GroupRouteContext {
  params: Promise<{ id: string }>;
}

function errorResponse(message: string, status: number) {
  return NextResponse.json({ error: message }, { status });
}

async function detailResponse(id_group: string, selfId: string) {
  try {
    const detail = await loadGroupDetail(id_group, selfId);
    if (!detail) return errorResponse("Grupo não encontrado.", 404);
    return NextResponse.json(detail);
  } catch (err) {
    return errorResponse(err instanceof Error ? err.message : "Falha ao carregar o grupo.", 500);
  }
}

/**
 * GET /api/groups/group/[id]
 * The group with its modules and people. Only for its active members.
 */
async function GET(_request: Request, ctx: GroupRouteContext) {
  const { session, response } = await getRequiredSession();
  if (response) return response;

  const { id } = await ctx.params;
  const access = await requireGroupMember(session.user.id_user, id);
  if (access.response) return access.response;

  return detailResponse(id, session.user.id_user);
}

/**
 * PATCH /api/groups/group/[id]
 * Renames the group or changes the modules it can open. Only for "Pode editar".
 * Body: { ds_name?: string; ds_modules?: GroupModuleKey[] }
 */
async function PATCH(request: Request, ctx: GroupRouteContext) {
  const { session, response } = await getRequiredSession();
  if (response) return response;

  const { id } = await ctx.params;
  const access = await requireGroupMember(session.user.id_user, id, { needEdit: true });
  if (access.response) return access.response;

  const parsed = groupUpdateSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return errorResponse(parsed.error.issues[0]?.message ?? "Dados inválidos.", 400);
  }

  const { error } = await supabaseAdmin.from("tbl_groups").update(parsed.data).eq("id_group", id);
  if (error) return errorResponse(`Falha ao salvar o grupo: ${error.message}`, 500);

  return detailResponse(id, session.user.id_user);
}

/**
 * DELETE /api/groups/group/[id]
 * Deletes the group and every membership. Only the creator can.
 */
async function DELETE(_request: Request, ctx: GroupRouteContext) {
  const { session, response } = await getRequiredSession();
  if (response) return response;

  const { id } = await ctx.params;
  const access = await requireGroupMember(session.user.id_user, id);
  if (access.response) return access.response;
  if (!access.membership.is_creator) {
    return errorResponse("Só quem criou o grupo pode excluí-lo.", 403);
  }

  const { error } = await supabaseAdmin.from("tbl_groups").delete().eq("id_group", id);
  if (error) return errorResponse(`Falha ao excluir o grupo: ${error.message}`, 500);

  return NextResponse.json({ id_group: id });
}

export { GET, PATCH, DELETE };
