import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";
import { getRequiredSession } from "@/lib/api-auth";
import { denyUnlessWalletAccess } from "@/lib/wallet-access";
import { isAvailableModule } from "@/helpers/modules";

/**
 * GET /api/modules/wallet-module?wallet_id=
 * The modules the wallet already turned on or off (one row per module; no row means off).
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
    .from("tbl_wallet_modules")
    .select("*")
    .eq("id_user_wallet", id_user_wallet);

  if (error) {
    return NextResponse.json(
      { error: `Failed to fetch modules: ${error.message}` },
      { status: 500 },
    );
  }

  return NextResponse.json(data);
}

/**
 * PUT /api/modules/wallet-module
 * Turns a module on or off (creates the row the first time).
 * Body: { id_user_wallet: string; ds_module: ModuleKey; fl_enabled: boolean }
 */
export async function PUT(request: Request) {
  const { session, response } = await getRequiredSession();
  if (response) return response;

  const body = (await request.json()) as Record<string, unknown>;
  const denied = await denyUnlessWalletAccess(
    session.user.id_user,
    [body.id_user_wallet],
    { mode: "own" },
  );
  if (denied) return denied;

  const { id_user_wallet, ds_module, fl_enabled } = body;
  if (typeof id_user_wallet !== "string" || !id_user_wallet || typeof fl_enabled !== "boolean") {
    return NextResponse.json(
      { error: "id_user_wallet, ds_module and fl_enabled are required" },
      { status: 400 },
    );
  }

  if (!isAvailableModule(ds_module)) {
    return NextResponse.json({ error: "Esse módulo ainda não está disponível." }, { status: 400 });
  }

  const { data, error } = await supabaseAdmin
    .from("tbl_wallet_modules")
    .upsert({ id_user_wallet, ds_module, fl_enabled }, { onConflict: "id_user_wallet,ds_module" })
    .select()
    .single();

  if (error) {
    return NextResponse.json(
      { error: `Failed to save module: ${error.message}` },
      { status: 500 },
    );
  }

  return NextResponse.json(data);
}
