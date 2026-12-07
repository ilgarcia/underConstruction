import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";
import { getRequiredSession } from "@/lib/api-auth";
import { denyUnlessRecordAccess, denyUnlessWalletAccess } from "@/lib/wallet-access";

const MONTH_KEY = /^\d{4}-\d{2}-01$/;
const DATE = /^\d{4}-\d{2}-\d{2}$/;

interface ReceiptKey {
  id_receivable?: string;
  dt_month?: string;
}

/** Validates the receivable + reference month pair that identifies a receipt. */
function readKey(body: ReceiptKey): { id_receivable: string; dt_month: string } | null {
  if (!body.id_receivable || !MONTH_KEY.test(body.dt_month ?? "")) return null;
  return { id_receivable: body.id_receivable, dt_month: body.dt_month ?? "" };
}

/**
 * GET /api/cash-flow/receivable-payment?wallet_id=
 * Fetches the receipts of every receivable in a wallet.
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
    .from("tbl_receivable_payments")
    // Empty inner embed: filters by the receivable's wallet without returning the receivable
    .select(
      "id_receivable_payment, id_receivable, dt_month, dt_received, dt_created, dt_updated, "
        + "tbl_receivables!inner()",
    )
    .eq("tbl_receivables.id_user_wallet", id_user_wallet)
    .order("dt_month", { ascending: true });

  if (error) {
    return NextResponse.json(
      { error: `Failed to fetch receivable payments: ${error.message}` },
      { status: 500 },
    );
  }

  return NextResponse.json(data);
}

/**
 * POST /api/cash-flow/receivable-payment
 * Marks a receivable as received for a reference month (creates or updates the receipt).
 * Body: { id_receivable: string; dt_month: "YYYY-MM-01"; dt_received?: "YYYY-MM-DD" }
 * dt_received comes from the browser so it follows the user's local date, not the server's.
 */
export async function POST(request: Request) {
  const { session, response } = await getRequiredSession();
  if (response) return response;

  const body = (await request.json()) as ReceiptKey & { dt_received?: string };
  const key = readKey(body);
  const denied = await denyUnlessRecordAccess(
    session.user.id_user,
    "tbl_receivables",
    "id_receivable",
    [key?.id_receivable],
  );
  if (denied) return denied;

  if (!key || (body.dt_received !== undefined && !DATE.test(body.dt_received))) {
    return NextResponse.json(
      {
        error:
          "id_receivable and dt_month (YYYY-MM-01) are required; dt_received must be YYYY-MM-DD",
      },
      { status: 400 },
    );
  }

  const { data, error } = await supabaseAdmin
    .from("tbl_receivable_payments")
    .upsert(
      { ...key, ...(body.dt_received && { dt_received: body.dt_received }) },
      { onConflict: "id_receivable,dt_month" },
    )
    .select()
    .single();

  if (error) {
    return NextResponse.json(
      { error: `Failed to save receivable payment: ${error.message}` },
      { status: 500 },
    );
  }

  return NextResponse.json(data, { status: 201 });
}

/**
 * DELETE /api/cash-flow/receivable-payment
 * Undoes a receipt: the receivable counts again in its reference month.
 * Body: { id_receivable: string; dt_month: "YYYY-MM-01" }
 */
export async function DELETE(request: Request) {
  const { session, response } = await getRequiredSession();
  if (response) return response;

  const key = readKey((await request.json()) as ReceiptKey);
  const denied = await denyUnlessRecordAccess(
    session.user.id_user,
    "tbl_receivables",
    "id_receivable",
    [key?.id_receivable],
  );
  if (denied) return denied;

  if (!key) {
    return NextResponse.json(
      { error: "id_receivable and dt_month (YYYY-MM-01) are required" },
      { status: 400 },
    );
  }

  const { error } = await supabaseAdmin
    .from("tbl_receivable_payments")
    .delete()
    .eq("id_receivable", key.id_receivable)
    .eq("dt_month", key.dt_month);

  if (error) {
    return NextResponse.json(
      { error: `Failed to delete receivable payment: ${error.message}` },
      { status: 500 },
    );
  }

  return NextResponse.json({ success: true });
}
