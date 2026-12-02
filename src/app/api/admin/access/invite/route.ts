import { NextResponse } from "next/server";
import { z } from "zod";
import { supabaseAdmin } from "@/lib/supabase";
import { getRequiredAdminSession } from "@/lib/api-auth";
import { issueAccessInvite } from "@/lib/access-invite";
import { isAssignableRole, type AccessStatus } from "@/helpers/access";
import type { AccessInviteResult } from "@/hooks/access/types";

const bodySchema = z.object({ id_allowed_user: z.string().uuid() });

function errorResponse(message: string, status: number) {
  return NextResponse.json({ error: message }, { status });
}

/**
 * POST /api/admin/access/invite
 * Sends the confirmation e-mail again with a new link (the old one stops working).
 * Body: { id_allowed_user: string }. Only for accesses still waiting for confirmation.
 */
async function POST(request: Request) {
  const { session, response } = await getRequiredAdminSession();
  if (response) return response;

  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return errorResponse("Parâmetro id_allowed_user inválido.", 400);
  const { id_allowed_user } = parsed.data;

  const { data: allowed, error } = await supabaseAdmin
    .from("tbl_allowed_users")
    .select("ds_email, ds_invite_status")
    .eq("id_allowed_user", id_allowed_user)
    .maybeSingle<{ ds_email: string; ds_invite_status: AccessStatus }>();

  if (error) return errorResponse(`Falha ao carregar o acesso: ${error.message}`, 500);
  if (!allowed) return errorResponse("Acesso não encontrado.", 404);
  if (allowed.ds_invite_status !== "pending") {
    return errorResponse("Esse acesso não está aguardando confirmação.", 400);
  }

  const { data: user, error: userError } = await supabaseAdmin
    .from("tbl_users")
    .select("ds_role")
    .eq("ds_email", allowed.ds_email)
    .maybeSingle<{ ds_role: string }>();

  if (userError) return errorResponse(`Falha ao carregar o usuário: ${userError.message}`, 500);
  const ds_role = user && isAssignableRole(user.ds_role) ? user.ds_role : "user";

  const invite = await issueAccessInvite({
    id_allowed_user,
    ds_email: allowed.ds_email,
    ds_role,
    invitedBy: session.user.name ?? session.user.email,
  });

  if (!invite.email_sent) {
    return errorResponse(invite.email_error ?? "Falha ao enviar o e-mail.", 502);
  }

  const body: AccessInviteResult = { id_allowed_user, ...invite };
  return NextResponse.json(body);
}

export { POST };
