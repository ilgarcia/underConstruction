import { NextResponse } from "next/server";
import { z } from "zod";
import { supabaseAdmin } from "@/lib/supabase";
import { getRequiredAdminSession } from "@/lib/api-auth";
import {
  accessCreateSchema,
  accessUpdateSchema,
  isAccessRole,
  normalizeEmail,
  type AccessStatus,
} from "@/helpers/access";
import { issueAccessInvite } from "@/lib/access-invite";
import type { AccessCreateResult, AccessRecord } from "@/hooks/access/types";

interface AllowedRow {
  id_allowed_user: string;
  ds_email: string;
  ds_invite_status: AccessStatus;
  dt_created: string;
}

interface UserRow {
  ds_email: string;
  ds_name: string | null;
  ds_role: string;
}

const ALLOWED_COLUMNS = "id_allowed_user, ds_email, ds_invite_status, dt_created";
const USER_COLUMNS = "ds_email, ds_name, ds_role";
const OWNER_LOCKED = "O Proprietário só pode ser alterado pelo banco de dados.";

function toRecord(allowed: AllowedRow, user: UserRow | null, selfEmail: string): AccessRecord {
  const ds_role = user && isAccessRole(user.ds_role) ? user.ds_role : "user";
  const is_self = allowed.ds_email === selfEmail;
  return {
    ...allowed,
    ds_role,
    ds_name: user?.ds_name ?? null,
    is_self,
    is_locked: is_self || ds_role === "owner",
  };
}

function errorResponse(message: string, status: number) {
  return NextResponse.json({ error: message }, { status });
}

async function findAllowed(id_allowed_user: string) {
  return supabaseAdmin
    .from("tbl_allowed_users")
    .select(ALLOWED_COLUMNS)
    .eq("id_allowed_user", id_allowed_user)
    .maybeSingle<AllowedRow>();
}

async function findUser(ds_email: string) {
  return supabaseAdmin
    .from("tbl_users")
    .select(USER_COLUMNS)
    .eq("ds_email", ds_email)
    .maybeSingle<UserRow>();
}

/**
 * Loads a row that is about to change and refuses the ones nobody may touch on screen:
 * the caller's own and any Proprietário.
 */
async function loadEditable(id_allowed_user: string, selfEmail: string) {
  const { data: current, error } = await findAllowed(id_allowed_user);
  if (error) {
    return { response: errorResponse(`Falha ao carregar o acesso: ${error.message}`, 500) };
  }
  if (!current) return { response: errorResponse("Acesso não encontrado.", 404) };
  if (current.ds_email === selfEmail) {
    return { response: errorResponse("Você não pode alterar o seu próprio acesso.", 400) };
  }

  const { data: user, error: userError } = await findUser(current.ds_email);
  if (userError) {
    return { response: errorResponse(`Falha ao carregar o usuário: ${userError.message}`, 500) };
  }
  if (user?.ds_role === "owner") return { response: errorResponse(OWNER_LOCKED, 403) };

  return { current, user, response: null };
}

/**
 * GET /api/admin/access
 * Lists every e-mail on the allow list with the level of its user.
 */
async function GET() {
  const { session, response } = await getRequiredAdminSession();
  if (response) return response;

  const { data: allowed, error } = await supabaseAdmin
    .from("tbl_allowed_users")
    .select(ALLOWED_COLUMNS)
    .order("dt_created", { ascending: true })
    .returns<AllowedRow[]>();

  if (error) return errorResponse(`Falha ao carregar os acessos: ${error.message}`, 500);

  const emails = allowed.map((row) => row.ds_email);
  const { data: users, error: usersError } = await supabaseAdmin
    .from("tbl_users")
    .select(USER_COLUMNS)
    .in("ds_email", emails.length > 0 ? emails : [""])
    .returns<UserRow[]>();

  if (usersError) {
    return errorResponse(`Falha ao carregar os usuários: ${usersError.message}`, 500);
  }

  const usersByEmail = new Map(users.map((user) => [user.ds_email, user]));
  const selfEmail = normalizeEmail(session.user.email);

  return NextResponse.json(
    allowed.map((row) => toRecord(row, usersByEmail.get(row.ds_email) ?? null, selfEmail)),
  );
}

/**
 * POST /api/admin/access
 * Gives an e-mail access with a level. Body: { ds_email: string; ds_role: "admin" | "user" }
 * The access starts "pending" and the person gets an e-mail with a confirmation link;
 * it only becomes "accepted" (and login works) after they confirm.
 * Posting a pending or removed e-mail again sends a new link with the new level.
 */
async function POST(request: Request) {
  const { session, response } = await getRequiredAdminSession();
  if (response) return response;

  const parsed = accessCreateSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return errorResponse(parsed.error.issues[0]?.message ?? "Dados inválidos.", 400);
  }
  const { ds_email, ds_role } = parsed.data;

  const { data: existing, error: findError } = await supabaseAdmin
    .from("tbl_allowed_users")
    .select("ds_invite_status")
    .eq("ds_email", ds_email)
    .maybeSingle<{ ds_invite_status: AccessStatus }>();

  if (findError) return errorResponse(`Falha ao verificar o e-mail: ${findError.message}`, 500);
  if (existing?.ds_invite_status === "accepted") {
    return errorResponse("Esse e-mail já tem acesso.", 409);
  }

  const { data: currentUser, error: userFindError } = await findUser(ds_email);
  if (userFindError) {
    return errorResponse(`Falha ao verificar o usuário: ${userFindError.message}`, 500);
  }
  if (currentUser?.ds_role === "owner") return errorResponse(OWNER_LOCKED, 403);

  // O usuário é criado já com o nível escolhido; no primeiro login o Google só completa o nome
  const { error: userError } = await supabaseAdmin
    .from("tbl_users")
    .upsert({ ds_email, ds_role }, { onConflict: "ds_email" });

  if (userError) return errorResponse(`Falha ao salvar o usuário: ${userError.message}`, 500);

  // Fica pendente até a pessoa clicar no link do e-mail (o login só aceita 'accepted')
  const { data: allowed, error } = await supabaseAdmin
    .from("tbl_allowed_users")
    .upsert(
      { ds_email, ds_invite_status: "pending", dt_confirmed: null },
      { onConflict: "ds_email" },
    )
    .select(ALLOWED_COLUMNS)
    .single<AllowedRow>();

  if (error) return errorResponse(`Falha ao liberar o acesso: ${error.message}`, 500);

  const invite = await issueAccessInvite({
    id_allowed_user: allowed.id_allowed_user,
    ds_email,
    ds_role,
    invitedBy: session.user.name ?? session.user.email,
  });

  const { data: user } = await findUser(ds_email);
  const selfEmail = normalizeEmail(session.user.email);
  const body: AccessCreateResult = { ...toRecord(allowed, user, selfEmail), ...invite };
  return NextResponse.json(body, { status: 201 });
}

/**
 * PATCH /api/admin/access
 * Changes the level and/or removes or gives back the access of one e-mail.
 * Body: { id_allowed_user: string; ds_role?: "admin" | "user";
 *         ds_invite_status?: "accepted" | "revoked" }
 * Nobody changes their own row or a Proprietário's, so an admin is always left.
 */
async function PATCH(request: Request) {
  const { session, response } = await getRequiredAdminSession();
  if (response) return response;

  const parsed = accessUpdateSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return errorResponse(parsed.error.issues[0]?.message ?? "Dados inválidos.", 400);
  }
  const { id_allowed_user, ds_role, ds_invite_status } = parsed.data;

  const selfEmail = normalizeEmail(session.user.email);
  const editable = await loadEditable(id_allowed_user, selfEmail);
  if (editable.response) return editable.response;
  const { current } = editable;

  if (ds_role) {
    const { error } = await supabaseAdmin
      .from("tbl_users")
      .upsert({ ds_email: current.ds_email, ds_role }, { onConflict: "ds_email" });
    if (error) return errorResponse(`Falha ao alterar o nível: ${error.message}`, 500);
  }

  let allowed = current;
  if (ds_invite_status && ds_invite_status !== current.ds_invite_status) {
    const { data, error } = await supabaseAdmin
      .from("tbl_allowed_users")
      .update({ ds_invite_status })
      .eq("id_allowed_user", id_allowed_user)
      .select(ALLOWED_COLUMNS)
      .single<AllowedRow>();
    if (error) return errorResponse(`Falha ao alterar o acesso: ${error.message}`, 500);
    allowed = data;
  }

  const { data: user } = await findUser(current.ds_email);
  return NextResponse.json(toRecord(allowed, user, selfEmail));
}

/**
 * DELETE /api/admin/access?id=<id_allowed_user>
 * Deletes an e-mail from the list. Only rows whose access was already removed, so a
 * misclick cannot lock someone out. The user's data (tbl_users and wallet) is kept.
 */
async function DELETE(request: Request) {
  const { session, response } = await getRequiredAdminSession();
  if (response) return response;

  const id_allowed_user = new URL(request.url).searchParams.get("id");
  if (!id_allowed_user || !z.string().uuid().safeParse(id_allowed_user).success) {
    return errorResponse("Parâmetro id inválido.", 400);
  }

  const editable = await loadEditable(id_allowed_user, normalizeEmail(session.user.email));
  if (editable.response) return editable.response;

  if (editable.current.ds_invite_status === "accepted") {
    return errorResponse("Remova o acesso antes de excluir o e-mail da lista.", 400);
  }

  const { error } = await supabaseAdmin
    .from("tbl_allowed_users")
    .delete()
    .eq("id_allowed_user", id_allowed_user);

  if (error) return errorResponse(`Falha ao excluir: ${error.message}`, 500);
  return NextResponse.json({ id_allowed_user });
}

export { GET, POST, PATCH, DELETE };
