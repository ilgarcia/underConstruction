import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";
import { getRequiredSession } from "@/lib/api-auth";
import { getUserAccess } from "@/lib/access";
import { issueGroupInvite } from "@/lib/group-invite";
import { loadGroupDetail, loadGroupList } from "@/lib/group-members";
import { normalizeEmail } from "@/helpers/access";
import { groupCreateSchema, type GroupInviteData } from "@/helpers/groups";
import type { GroupCreateResult, GroupInviteOutcome } from "@/hooks/groups/types";

function errorResponse(message: string, status: number) {
  return NextResponse.json({ error: message }, { status });
}

function failure(err: unknown) {
  return errorResponse(err instanceof Error ? err.message : "Falha ao carregar os grupos.", 500);
}

/**
 * GET /api/groups/group
 * The groups the user is active in, plus the invites still waiting for their confirmation.
 */
async function GET() {
  const { session, response } = await getRequiredSession();
  if (response) return response;

  try {
    return NextResponse.json(await loadGroupList(session.user.id_user));
  } catch (err) {
    return failure(err);
  }
}

/**
 * POST /api/groups/group
 * Creates a group with its modules and invites. The creator joins at once with "Pode editar";
 * each invited person gets an e-mail and only joins after confirming it.
 * Body: { ds_name: string; ds_modules: GroupModuleKey[]; invites: { ds_email, ds_permission }[] }
 * Every invited e-mail must have an active account, or nothing is created.
 */
async function POST(request: Request) {
  const { session, response } = await getRequiredSession();
  if (response) return response;
  const selfId = session.user.id_user;
  const selfEmail = normalizeEmail(session.user.email ?? "");

  const parsed = groupCreateSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return errorResponse(parsed.error.issues[0]?.message ?? "Dados inválidos.", 400);
  }
  const { ds_name, ds_modules } = parsed.data;

  // One invite per e-mail (the last permission wins), never the creator
  const byEmail = new Map<string, GroupInviteData>();
  for (const invite of parsed.data.invites) {
    if (invite.ds_email !== selfEmail) byEmail.set(invite.ds_email, invite);
  }
  const invites = [...byEmail.values()];

  const accesses = await Promise.all(invites.map((invite) => getUserAccess(invite.ds_email)));
  const missing = invites.filter((_, index) => accesses[index] === null);
  if (missing.length > 0) {
    return errorResponse(
      `Não encontramos uma conta do Peach Organizer com o e-mail ${missing[0].ds_email}.`,
      400,
    );
  }

  const { data: group, error } = await supabaseAdmin
    .from("tbl_groups")
    .insert({ ds_name, ds_modules, id_creator_user: selfId })
    .select("id_group")
    .single<{ id_group: string }>();

  if (error) return errorResponse(`Falha ao criar o grupo: ${error.message}`, 500);

  const now = new Date().toISOString();
  const { data: inserted, error: membersError } = await supabaseAdmin
    .from("tbl_group_members")
    .insert([
      {
        id_group: group.id_group,
        id_user: selfId,
        ds_permission: "edit",
        ds_status: "accepted",
        dt_confirmed: now,
      },
      ...invites.map((invite, index) => ({
        id_group: group.id_group,
        id_user: accesses[index]?.id_user,
        ds_permission: invite.ds_permission,
        ds_status: "pending",
        id_invited_by: selfId,
      })),
    ])
    .select("id_group_member, id_user")
    .returns<{ id_group_member: string; id_user: string }[]>();

  if (membersError) {
    // Without its people the group is useless: undo it
    await supabaseAdmin.from("tbl_groups").delete().eq("id_group", group.id_group);
    return errorResponse(`Falha ao salvar as pessoas do grupo: ${membersError.message}`, 500);
  }

  const memberIdByUser = new Map(inserted.map((row) => [row.id_user, row.id_group_member]));
  const invitedBy = session.user.name ?? session.user.email ?? "Alguém";

  const outcomes: GroupInviteOutcome[] = await Promise.all(
    invites.map(async (invite, index) => {
      const id_group_member = memberIdByUser.get(accesses[index]?.id_user ?? "");
      if (!id_group_member) {
        return { ds_email: invite.ds_email, email_sent: false, email_error: "Convite não salvo." };
      }
      const result = await issueGroupInvite({
        id_group_member,
        ds_email: invite.ds_email,
        ds_group_name: ds_name,
        ds_permission: invite.ds_permission,
        invitedBy,
      });
      return { ds_email: invite.ds_email, ...result };
    }),
  );

  try {
    const detail = await loadGroupDetail(group.id_group, selfId);
    if (!detail) return errorResponse("Grupo não encontrado.", 404);
    const body: GroupCreateResult = { group: detail, invites: outcomes };
    return NextResponse.json(body, { status: 201 });
  } catch (err) {
    return failure(err);
  }
}

export { GET, POST };
