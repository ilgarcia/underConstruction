import { NextResponse } from "next/server";
import { z } from "zod";
import { supabaseAdmin } from "@/lib/supabase";
import { getRequiredSession } from "@/lib/api-auth";
import { requireGroupMember } from "@/lib/group-access";
import { issueGroupInvite } from "@/lib/group-invite";
import { loadGroupDetail } from "@/lib/group-members";
import type { GroupMemberInviteResult } from "@/hooks/groups/types";

const bodySchema = z.object({ id_group_member: z.string().uuid() });

function errorResponse(message: string, status: number) {
  return NextResponse.json({ error: message }, { status });
}

/**
 * POST /api/groups/member/invite
 * Sends the group invite again with a new link (the old one stops working).
 * Body: { id_group_member: string }. Only for people still waiting for confirmation.
 */
async function POST(request: Request) {
  const { session, response } = await getRequiredSession();
  if (response) return response;
  const selfId = session.user.id_user;

  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return errorResponse("Parâmetro id_group_member inválido.", 400);
  const { id_group_member } = parsed.data;

  const { data: row, error } = await supabaseAdmin
    .from("tbl_group_members")
    .select("id_group")
    .eq("id_group_member", id_group_member)
    .maybeSingle<{ id_group: string }>();

  if (error) return errorResponse(`Falha ao carregar o convite: ${error.message}`, 500);
  if (!row) return errorResponse("Convite não encontrado.", 404);

  const access = await requireGroupMember(selfId, row.id_group);
  if (access.response) return access.response;

  try {
    const detail = await loadGroupDetail(row.id_group, selfId);
    const member = detail?.members.find((m) => m.id_group_member === id_group_member);
    if (!detail || !member) return errorResponse("Convite não encontrado.", 404);
    if (member.ds_status !== "pending") {
      return errorResponse("Essa pessoa já confirmou o convite.", 400);
    }

    const outcome = await issueGroupInvite({
      id_group_member,
      ds_email: member.ds_email,
      ds_group_name: detail.ds_name,
      ds_permission: member.ds_permission,
      invitedBy: session.user.name ?? session.user.email ?? "Alguém",
    });
    if (!outcome.email_sent) {
      return errorResponse(outcome.email_error ?? "Falha ao enviar o e-mail.", 502);
    }

    const body: GroupMemberInviteResult = { member, ds_email: member.ds_email, ...outcome };
    return NextResponse.json(body);
  } catch (err) {
    return errorResponse(err instanceof Error ? err.message : "Falha ao reenviar.", 500);
  }
}

export { POST };
