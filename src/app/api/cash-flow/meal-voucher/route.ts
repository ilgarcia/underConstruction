import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";
import { getRequiredSession } from "@/lib/api-auth";
import { denyUnlessWalletAccess } from "@/lib/wallet-access";

type MealVoucherField = "vl_balance" | "vl_amount" | "vl_day";

/** Reads the fields being changed; null when any of them is invalid or none was sent. */
function readChanges(body: Record<string, unknown>): Partial<Record<MealVoucherField, number>> | null {
  const changes: Partial<Record<MealVoucherField, number>> = {};

  for (const key of ["vl_balance", "vl_amount"] as const) {
    if (body[key] === undefined) continue;
    const value = body[key];
    if (typeof value !== "number" || !Number.isFinite(value) || value < 0) return null;
    changes[key] = Math.round(value * 100) / 100;
  }

  if (body.vl_day !== undefined) {
    const day = body.vl_day;
    if (typeof day !== "number" || !Number.isInteger(day) || day < 1 || day > 31) return null;
    changes.vl_day = day;
  }

  return Object.keys(changes).length > 0 ? changes : null;
}

/**
 * GET /api/cash-flow/meal-voucher?wallet_id=
 * The meal voucher of the wallet, or null when nothing was filled in yet.
 */
export async function GET(request: Request) {
  const { session, response } = await getRequiredSession();
  if (response) return response;

  const { searchParams } = new URL(request.url);
  const id_user_wallet = searchParams.get("wallet_id");
  const denied = await denyUnlessWalletAccess(
    session.user.id_user,
    [id_user_wallet],
    { mode: "read", module: "meal_voucher" },
  );
  if (denied) return denied;

  if (!id_user_wallet) {
    return NextResponse.json({ error: "wallet_id query parameter is required" }, { status: 400 });
  }

  const { data, error } = await supabaseAdmin
    .from("tbl_meal_vouchers")
    .select("*")
    .eq("id_user_wallet", id_user_wallet)
    .maybeSingle();

  if (error) {
    return NextResponse.json(
      { error: `Failed to fetch meal voucher: ${error.message}` },
      { status: 500 },
    );
  }

  return NextResponse.json(data);
}

/**
 * PUT /api/cash-flow/meal-voucher
 * Saves one or more fields of the meal voucher (creates the row the first time).
 * Body: { id_user_wallet: string; vl_balance?: number; vl_amount?: number; vl_day?: number }
 */
export async function PUT(request: Request) {
  const { session, response } = await getRequiredSession();
  if (response) return response;

  const body = (await request.json()) as Record<string, unknown>;
  const denied = await denyUnlessWalletAccess(
    session.user.id_user,
    [body.id_user_wallet],
    { module: "meal_voucher" },
  );
  if (denied) return denied;

  const changes = readChanges(body);
  if (typeof body.id_user_wallet !== "string" || !body.id_user_wallet || !changes) {
    return NextResponse.json(
      {
        error:
          "id_user_wallet and at least one valid field are required (vl_balance and vl_amount "
          + ">= 0, vl_day between 1 and 31)",
      },
      { status: 400 },
    );
  }

  const { data, error } = await supabaseAdmin
    .from("tbl_meal_vouchers")
    .upsert({ id_user_wallet: body.id_user_wallet, ...changes }, { onConflict: "id_user_wallet" })
    .select()
    .single();

  if (error) {
    return NextResponse.json(
      { error: `Failed to save meal voucher: ${error.message}` },
      { status: 500 },
    );
  }

  return NextResponse.json(data);
}
