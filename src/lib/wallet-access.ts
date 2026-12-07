import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";
import type { GroupModuleKey } from "@/helpers/groups";

/**
 * Access checks for the cash-flow routes. Each person has their own wallet, and a group
 * shares it with the other active people of the group:
 * - "read": the user's own wallet, or one of a person active in a group with the user
 *   whose modules include `module` (cash_flow by default).
 * - "write" (default): the same, but only in groups where the user has "Pode editar".
 * - "own": only the user's own wallet (module settings, month history).
 * Every check returns a response to send back when access is denied, or null to go on.
 * Ids that are not strings are ignored, and an empty list passes, so each route keeps
 * answering 400 for missing fields with its own validation.
 */

type WalletAccessMode = "read" | "write" | "own";

interface WalletAccessOptions {
  mode?: WalletAccessMode;
  /** Group module that shares this data (cash_flow by default). */
  module?: GroupModuleKey;
}

/** Tables whose rows hang straight off a wallet (id_user_wallet column). */
type WalletTable = "tbl_expenses" | "tbl_extra_expenses" | "tbl_receivables" | "tbl_credit_cards";

/** Tables whose rows hang off a credit card (id_credit_card column). */
type CardTable = "tbl_credit_card_balances";

interface MemberRow {
  id_group: string;
  id_user: string;
  ds_permission: string;
}

function forbidden() {
  return NextResponse.json({ error: "Você não tem acesso a esses dados." }, { status: 403 });
}

function failed(message: string) {
  return NextResponse.json({ error: `Failed to check access: ${message}` }, { status: 500 });
}

function toIds(values: unknown): string[] {
  const list: unknown[] = Array.isArray(values) ? values : [];
  return [...new Set(list.filter((id): id is string => typeof id === "string" && id !== ""))];
}

/** The wallet of the user, or null when they have none yet. */
async function getOwnWalletId(id_user: string): Promise<string | null> {
  const { data } = await supabaseAdmin
    .from("tbl_user_wallet")
    .select("id_user_wallet")
    .eq("id_user", id_user)
    .maybeSingle<{ id_user_wallet: string }>();
  return data?.id_user_wallet ?? null;
}

/**
 * Users whose data the user reaches through groups: active people of the groups where the
 * user is active and that have the module on. With needEdit, only groups where the user
 * has "Pode editar".
 */
async function getSharedUserIds(
  id_user: string,
  module: GroupModuleKey,
  needEdit: boolean,
): Promise<string[]> {
  const { data: own, error } = await supabaseAdmin
    .from("tbl_group_members")
    .select("id_group, id_user, ds_permission")
    .eq("id_user", id_user)
    .eq("ds_status", "accepted")
    .returns<MemberRow[]>();

  if (error) throw new Error(error.message);
  const candidates = own
    .filter((row) => !needEdit || row.ds_permission === "edit")
    .map((row) => row.id_group);
  if (candidates.length === 0) return [];

  const { data: groups, error: groupsError } = await supabaseAdmin
    .from("tbl_groups")
    .select("id_group")
    .in("id_group", candidates)
    .contains("ds_modules", [module])
    .returns<Array<{ id_group: string }>>();

  if (groupsError) throw new Error(groupsError.message);
  if (groups.length === 0) return [];

  const { data: members, error: membersError } = await supabaseAdmin
    .from("tbl_group_members")
    .select("id_group, id_user, ds_permission")
    .in("id_group", groups.map((group) => group.id_group))
    .eq("ds_status", "accepted")
    .returns<MemberRow[]>();

  if (membersError) throw new Error(membersError.message);
  return [...new Set(members.map((row) => row.id_user).filter((id) => id !== id_user))];
}

/**
 * Null when every wallet id is reachable with the given mode, else the response to send.
 * The user's own wallet answers without touching the groups (the common case).
 */
async function checkWallets(
  id_user: string,
  ids: string[],
  { mode = "write", module = "cash_flow" }: WalletAccessOptions,
) {
  if (ids.length === 0) return null;

  const own = await getOwnWalletId(id_user);
  const others = ids.filter((id) => id !== own);
  if (others.length === 0) return null;
  if (mode === "own") return forbidden();

  try {
    const userIds = await getSharedUserIds(id_user, module, mode === "write");
    if (userIds.length === 0) return forbidden();

    const { data, error } = await supabaseAdmin
      .from("tbl_user_wallet")
      .select("id_user_wallet")
      .in("id_user_wallet", others)
      .in("id_user", userIds)
      .returns<Array<{ id_user_wallet: string }>>();

    if (error) return failed(error.message);
    return data.length === others.length ? null : forbidden();
  } catch (err) {
    return failed(err instanceof Error ? err.message : "unknown error");
  }
}

/** Every wallet id must be reachable by the user (see the modes above). */
async function denyUnlessWalletAccess(
  id_user: string,
  walletIds: unknown,
  options: WalletAccessOptions = {},
) {
  return checkWallets(id_user, toIds(walletIds), options);
}

/** Every row (by its id column) must exist and belong to a wallet the user reaches. */
async function denyUnlessRecordAccess(
  id_user: string,
  table: WalletTable,
  idColumn: string,
  recordIds: unknown,
  options: WalletAccessOptions = {},
) {
  const ids = toIds(recordIds);
  if (ids.length === 0) return null;

  const { data, error } = await supabaseAdmin
    .from(table)
    .select(`${idColumn}, id_user_wallet`)
    .in(idColumn, ids)
    .returns<Array<{ id_user_wallet: string }>>();

  if (error) return failed(error.message);
  if (data.length !== ids.length) return forbidden();
  return checkWallets(id_user, toIds(data.map((row) => row.id_user_wallet)), options);
}

/** Every credit card must belong to a wallet the user reaches. */
async function denyUnlessCardAccess(
  id_user: string,
  cardIds: unknown,
  options: WalletAccessOptions = {},
) {
  return denyUnlessRecordAccess(id_user, "tbl_credit_cards", "id_credit_card", cardIds, options);
}

/** Every row of a card table must exist and belong to a card the user reaches. */
async function denyUnlessCardRecordAccess(
  id_user: string,
  table: CardTable,
  idColumn: string,
  recordIds: unknown,
  options: WalletAccessOptions = {},
) {
  const ids = toIds(recordIds);
  if (ids.length === 0) return null;

  const { data, error } = await supabaseAdmin
    .from(table)
    .select(`${idColumn}, id_credit_card`)
    .in(idColumn, ids)
    .returns<Array<{ id_credit_card: string }>>();

  if (error) return failed(error.message);
  if (data.length !== ids.length) return forbidden();
  return denyUnlessCardAccess(id_user, data.map((row) => row.id_credit_card), options);
}

export type { WalletAccessMode, WalletAccessOptions };
export {
  denyUnlessWalletAccess,
  denyUnlessRecordAccess,
  denyUnlessCardAccess,
  denyUnlessCardRecordAccess,
};
