import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";
import { getRequiredSession } from "@/lib/api-auth";
import { normalizeGroupModules } from "@/helpers/groups";
import type { CashFlowViewOptions, CashFlowViewPerson } from "@/hooks/cash-flow-view/types";

interface MemberRow {
  id_group: string;
  id_user: string;
  ds_permission: string;
}

interface GroupRow {
  id_group: string;
  ds_name: string;
  ds_modules: string[] | null;
}

function failed(message: string) {
  return NextResponse.json(
    { error: `Falha ao carregar os grupos: ${message}` },
    { status: 500 },
  );
}

/**
 * GET /api/cash-flow/view-options
 * What the picker at the top of the Fluxo de Caixa offers: the groups where the user is
 * active and that have the Fluxo de Caixa module on, each with its active people and their
 * wallets. can_edit is the user's own "Pode editar" in that group.
 */
async function GET() {
  const { session, response } = await getRequiredSession();
  if (response) return response;

  const selfId = session.user.id_user;
  const empty: CashFlowViewOptions = { groups: [] };

  const { data: own, error } = await supabaseAdmin
    .from("tbl_group_members")
    .select("id_group, id_user, ds_permission")
    .eq("id_user", selfId)
    .eq("ds_status", "accepted")
    .returns<MemberRow[]>();

  if (error) return failed(error.message);
  if (own.length === 0) return NextResponse.json(empty);

  const { data: groups, error: groupsError } = await supabaseAdmin
    .from("tbl_groups")
    .select("id_group, ds_name, ds_modules")
    .in("id_group", own.map((row) => row.id_group))
    .contains("ds_modules", ["cash_flow"])
    .order("ds_name", { ascending: true })
    .returns<GroupRow[]>();

  if (groupsError) return failed(groupsError.message);
  if (groups.length === 0) return NextResponse.json(empty);

  const { data: members, error: membersError } = await supabaseAdmin
    .from("tbl_group_members")
    .select("id_group, id_user, ds_permission")
    .in("id_group", groups.map((group) => group.id_group))
    .eq("ds_status", "accepted")
    .returns<MemberRow[]>();

  if (membersError) return failed(membersError.message);

  const userIds = [...new Set(members.map((row) => row.id_user))];
  const [{ data: users, error: usersError }, { data: wallets, error: walletsError }] =
    await Promise.all([
      supabaseAdmin
        .from("tbl_users")
        .select("id_user, ds_email, ds_name")
        .in("id_user", userIds)
        .returns<Array<{ id_user: string; ds_email: string; ds_name: string | null }>>(),
      supabaseAdmin
        .from("tbl_user_wallet")
        .select("id_user, id_user_wallet")
        .in("id_user", userIds)
        .returns<Array<{ id_user: string; id_user_wallet: string }>>(),
    ]);

  if (usersError) return failed(usersError.message);
  if (walletsError) return failed(walletsError.message);

  const userById = new Map(users.map((user) => [user.id_user, user]));
  const walletByUser = new Map(wallets.map((w) => [w.id_user, w.id_user_wallet]));
  const permissionByGroup = new Map(own.map((row) => [row.id_group, row.ds_permission]));

  const toPerson = (id_user: string): CashFlowViewPerson => {
    const user = userById.get(id_user);
    return {
      id_user,
      ds_name: id_user === selfId ? "Você" : (user?.ds_name ?? user?.ds_email ?? "Alguém"),
      id_user_wallet: walletByUser.get(id_user) ?? null,
      is_self: id_user === selfId,
    };
  };

  const result: CashFlowViewOptions = {
    groups: groups.map((group) => ({
      id_group: group.id_group,
      ds_name: group.ds_name,
      ds_modules: normalizeGroupModules(group.ds_modules ?? []),
      can_edit: permissionByGroup.get(group.id_group) === "edit",
      // The user first, then the others by name
      members: members
        .filter((row) => row.id_group === group.id_group)
        .map((row) => toPerson(row.id_user))
        .sort(
          (a, b) =>
            Number(b.is_self) - Number(a.is_self) || a.ds_name.localeCompare(b.ds_name, "pt-BR"),
        ),
    })),
  };

  return NextResponse.json(result);
}

export { GET };
