import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";
import { getRequiredSession } from "@/lib/api-auth";
import { denyUnlessRecordAccess, denyUnlessWalletAccess } from "@/lib/wallet-access";

/**
 * GET /api/cash-flow/expenses
 * Fetches expenses records by wallet id.
 */
export async function GET(request: Request) {
  const { session, response } = await getRequiredSession();
  if (response) return response;

  const { searchParams } = new URL(request.url);
  const id_user_wallet = searchParams.get("wallet_id");
  const denied = await denyUnlessWalletAccess(
    session.user.id_user,
    [id_user_wallet],
    { mode: "read" },
  );
  if (denied) return denied;

  if (!id_user_wallet) {
    return NextResponse.json(
      { error: "wallet_id query parameter is required" },
      { status: 400 },
    );
  }

  const { data, error } = await supabaseAdmin
    .from("tbl_expenses")
    .select("*")
    .eq("id_user_wallet", id_user_wallet)
    .order("vl_day", { ascending: true });

  if (error) {
    return NextResponse.json(
      { error: `Failed to fetch expensess: ${error.message}` },
      { status: 500 },
    );
  }

  return NextResponse.json(data);
}

/**
 * POST /api/cash-flow/expenses
 * Creates one or more new expenses records.
 */
export async function POST(request: Request) {
  const { session, response } = await getRequiredSession();
  if (response) return response;

  const body = await request.json();
  const isBatch = Array.isArray(body);
  // Cada item só pode ir para a própria carteira ou a de alguém do grupo com "Pode editar"
  const walletIds = (isBatch ? body : [body]).map(
    (item: Record<string, unknown>) => item.id_user_wallet,
  );
  const denied = await denyUnlessWalletAccess(session.user.id_user, walletIds);
  if (denied) return denied;

  if (isBatch) {
    if (body.length === 0) {
      return NextResponse.json({ error: "Empty batch" }, { status: 400 });
    }

    const { data, error } = await supabaseAdmin
      .from("tbl_expenses")
      .insert(
        body.map((item: Record<string, unknown>) => ({
          id_user_wallet: item.id_user_wallet,
          ds_description: item.ds_description,
          vl_amount: item.vl_amount,
          vl_day: item.vl_day,
        })),
      )
      .select();

    if (error) {
      return NextResponse.json(
        { error: `Failed to create expensess batch: ${error.message}` },
        { status: 500 },
      );
    }

    return NextResponse.json(data, { status: 201 });
  } else {
    const { id_user_wallet, ds_description, vl_amount, vl_day } = body;

    if (
      !id_user_wallet ||
      !ds_description ||
      vl_amount === undefined ||
      vl_day === undefined
    ) {
      return NextResponse.json(
        {
          error:
            "id_user_wallet, ds_description, vl_amount, and vl_day are required",
        },
        { status: 400 },
      );
    }

    const { data, error } = await supabaseAdmin
      .from("tbl_expenses")
      .insert({
        id_user_wallet,
        ds_description,
        vl_amount,
        vl_day,
      })
      .select()
      .single();

    if (error) {
      return NextResponse.json(
        { error: `Failed to create expenses: ${error.message}` },
        { status: 500 },
      );
    }

    return NextResponse.json(data, { status: 201 });
  }
}

/**
 * DELETE /api/cash-flow/expenses
 * Hard deletes expensess by a list of ids.
 */
export async function DELETE(request: Request) {
  const { session, response } = await getRequiredSession();
  if (response) return response;

  const { ids } = (await request.json()) as { ids: string[] };
  const denied = await denyUnlessRecordAccess(
    session.user.id_user,
    "tbl_expenses",
    "id_expense",
    ids,
  );
  if (denied) return denied;

  if (!ids || !Array.isArray(ids) || ids.length === 0) {
    return NextResponse.json(
      { error: "A list of ids is required" },
      { status: 400 },
    );
  }

  const { error } = await supabaseAdmin
    .from("tbl_expenses")
    .delete()
    .in("id_expense", ids);

  if (error) {
    return NextResponse.json(
      { error: `Failed to delete expensess: ${error.message}` },
      { status: 500 },
    );
  }

  return NextResponse.json({ success: true });
}

/**
 * PATCH /api/cash-flow/expenses
 * Updates an existing expenses record.
 */
export async function PATCH(request: Request) {
  const { session, response } = await getRequiredSession();
  if (response) return response;

  const body = (await request.json()) as {
    id_expense: string;
    ds_description?: string;
    vl_amount?: number;
    vl_day?: number;
  };

  const { id_expense, ds_description, vl_amount, vl_day } = body;
  const denied = await denyUnlessRecordAccess(
    session.user.id_user,
    "tbl_expenses",
    "id_expense",
    [id_expense],
  );
  if (denied) return denied;

  if (!id_expense) {
    return NextResponse.json(
      { error: "id_expense is required" },
      { status: 400 },
    );
  }

  const { data, error } = await supabaseAdmin
    .from("tbl_expenses")
    .update({
      ds_description,
      vl_amount,
      vl_day,
      dt_updated: new Date().toISOString(),
    })
    .eq("id_expense", id_expense)
    .select()
    .single();

  if (error) {
    return NextResponse.json(
      { error: `Failed to update expenses: ${error.message}` },
      { status: 500 },
    );
  }

  return NextResponse.json(data);
}
