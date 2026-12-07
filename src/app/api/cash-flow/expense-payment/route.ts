import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";
import { getRequiredSession } from "@/lib/api-auth";
import { denyUnlessRecordAccess, denyUnlessWalletAccess } from "@/lib/wallet-access";

const MONTH_KEY = /^\d{4}-\d{2}-01$/;
const DATE = /^\d{4}-\d{2}-\d{2}$/;

interface PaymentKey {
  id_expense?: string;
  dt_month?: string;
}

/** Validates the bill + reference month pair that identifies a payment. */
function readKey(body: PaymentKey): { id_expense: string; dt_month: string } | null {
  if (!body.id_expense || !MONTH_KEY.test(body.dt_month ?? "")) return null;
  return { id_expense: body.id_expense, dt_month: body.dt_month ?? "" };
}

/**
 * GET /api/cash-flow/expense-payment?wallet_id=
 * Fetches the payments of every fixed bill in a wallet.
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
    return NextResponse.json({ error: "wallet_id query parameter is required" }, { status: 400 });
  }

  const { data, error } = await supabaseAdmin
    .from("tbl_expense_payments")
    // Empty inner embed: filters by the bill's wallet without returning the bill
    .select(
      "id_expense_payment, id_expense, dt_month, dt_paid, dt_created, dt_updated, "
        + "tbl_expenses!inner()",
    )
    .eq("tbl_expenses.id_user_wallet", id_user_wallet)
    .order("dt_month", { ascending: true });

  if (error) {
    return NextResponse.json(
      { error: `Failed to fetch expense payments: ${error.message}` },
      { status: 500 },
    );
  }

  return NextResponse.json(data);
}

/**
 * POST /api/cash-flow/expense-payment
 * Marks a fixed bill as paid for a reference month (creates or updates the payment).
 * Body: { id_expense: string; dt_month: "YYYY-MM-01"; dt_paid?: "YYYY-MM-DD" }
 * dt_paid comes from the browser so it follows the user's local date, not the server's.
 */
export async function POST(request: Request) {
  const { session, response } = await getRequiredSession();
  if (response) return response;

  const body = (await request.json()) as PaymentKey & { dt_paid?: string };
  const key = readKey(body);
  const denied = await denyUnlessRecordAccess(
    session.user.id_user,
    "tbl_expenses",
    "id_expense",
    [key?.id_expense],
  );
  if (denied) return denied;

  if (!key || (body.dt_paid !== undefined && !DATE.test(body.dt_paid))) {
    return NextResponse.json(
      {
        error: "id_expense and dt_month (YYYY-MM-01) are required; dt_paid must be YYYY-MM-DD",
      },
      { status: 400 },
    );
  }

  const { data, error } = await supabaseAdmin
    .from("tbl_expense_payments")
    .upsert(
      { ...key, ...(body.dt_paid && { dt_paid: body.dt_paid }) },
      { onConflict: "id_expense,dt_month" },
    )
    .select()
    .single();

  if (error) {
    return NextResponse.json(
      { error: `Failed to save expense payment: ${error.message}` },
      { status: 500 },
    );
  }

  return NextResponse.json(data, { status: 201 });
}

/**
 * DELETE /api/cash-flow/expense-payment
 * Undoes a payment: the bill counts again in its reference month.
 * Body: { id_expense: string; dt_month: "YYYY-MM-01" }
 */
export async function DELETE(request: Request) {
  const { session, response } = await getRequiredSession();
  if (response) return response;

  const key = readKey((await request.json()) as PaymentKey);
  const denied = await denyUnlessRecordAccess(
    session.user.id_user,
    "tbl_expenses",
    "id_expense",
    [key?.id_expense],
  );
  if (denied) return denied;

  if (!key) {
    return NextResponse.json(
      { error: "id_expense and dt_month (YYYY-MM-01) are required" },
      { status: 400 },
    );
  }

  const { error } = await supabaseAdmin
    .from("tbl_expense_payments")
    .delete()
    .eq("id_expense", key.id_expense)
    .eq("dt_month", key.dt_month);

  if (error) {
    return NextResponse.json(
      { error: `Failed to delete expense payment: ${error.message}` },
      { status: 500 },
    );
  }

  return NextResponse.json({ success: true });
}
