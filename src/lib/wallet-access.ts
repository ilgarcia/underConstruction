import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";

/**
 * Ownership checks for the cash-flow routes. Each person has their own data: a route may
 * only read or change rows of the wallet that belongs to the signed-in user.
 * Every check returns a response to send back when access is denied, or null to go on.
 * Ids that are not strings are ignored, and an empty list passes, so each route keeps
 * answering 400 for missing fields with its own validation.
 */

/** Tables whose rows hang straight off a wallet (id_user_wallet column). */
type WalletTable = "tbl_expenses" | "tbl_extra_expenses" | "tbl_receivables" | "tbl_credit_cards";

/** Tables whose rows hang off a credit card (id_credit_card column). */
type CardTable = "tbl_credit_card_balances";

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

/** Every wallet id must be the user's own wallet. */
async function denyUnlessOwnWallet(id_user: string, walletIds: unknown) {
  const ids = toIds(walletIds);
  if (ids.length === 0) return null;

  const own = await getOwnWalletId(id_user);
  return own && ids.every((id) => id === own) ? null : forbidden();
}

/** Every row (by its id column) must exist and belong to the user's wallet. */
async function denyUnlessOwnRecords(
  id_user: string,
  table: WalletTable,
  idColumn: string,
  recordIds: unknown,
) {
  const ids = toIds(recordIds);
  if (ids.length === 0) return null;

  const own = await getOwnWalletId(id_user);
  if (!own) return forbidden();

  const { data, error } = await supabaseAdmin
    .from(table)
    .select(`${idColumn}, id_user_wallet`)
    .in(idColumn, ids)
    .returns<Array<{ id_user_wallet: string }>>();

  if (error) return failed(error.message);
  return data.length === ids.length && data.every((row) => row.id_user_wallet === own)
    ? null
    : forbidden();
}

/** Every credit card must belong to the user's wallet. */
async function denyUnlessOwnCards(id_user: string, cardIds: unknown) {
  return denyUnlessOwnRecords(id_user, "tbl_credit_cards", "id_credit_card", cardIds);
}

/** Every row of a card table must exist and belong to one of the user's cards. */
async function denyUnlessOwnCardRecords(
  id_user: string,
  table: CardTable,
  idColumn: string,
  recordIds: unknown,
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
  return denyUnlessOwnCards(id_user, data.map((row) => row.id_credit_card));
}

export {
  denyUnlessOwnWallet,
  denyUnlessOwnRecords,
  denyUnlessOwnCards,
  denyUnlessOwnCardRecords,
};
