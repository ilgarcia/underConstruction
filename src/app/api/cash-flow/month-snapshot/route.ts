import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";
import { getRequiredSession } from "@/lib/api-auth";
import { denyUnlessWalletAccess } from "@/lib/wallet-access";
import { isWritableMonth, keepLowest } from "@/helpers/month-snapshot";
import type { MonthSnapshotPayload } from "@/hooks/month-snapshot/types";

const MONTH_KEY = /^\d{4}-\d{2}-01$/;
const DATE = /^\d{4}-\d{2}-\d{2}$/;

const AMOUNTS = ["vl_receivables", "vl_expenses", "vl_card", "vl_extra"] as const;
const COUNTS = ["nr_receivables", "nr_expenses", "nr_card", "nr_extra"] as const;

/** Reads and validates the body of a save; null when any field is missing or invalid. */
function readPayload(body: Record<string, unknown>): MonthSnapshotPayload | null {
  const number = (key: string) => (typeof body[key] === "number" ? Number(body[key]) : NaN);
  const text = (key: string) => (typeof body[key] === "string" ? String(body[key]) : "");

  const amountsOk = AMOUNTS.every((key) => Number.isFinite(number(key)) && number(key) >= 0);
  const countsOk = COUNTS.every((key) => Number.isInteger(number(key)) && number(key) >= 0);
  const balancesOk = Number.isFinite(number("vl_closing")) && Number.isFinite(number("vl_lowest"));
  const datesOk = MONTH_KEY.test(text("dt_month")) && DATE.test(text("dt_lowest"));

  if (!text("id_user_wallet") || !amountsOk || !countsOk || !balancesOk || !datesOk) return null;

  return {
    id_user_wallet: text("id_user_wallet"),
    dt_month: text("dt_month"),
    vl_receivables: number("vl_receivables"),
    nr_receivables: number("nr_receivables"),
    vl_expenses: number("vl_expenses"),
    nr_expenses: number("nr_expenses"),
    vl_card: number("vl_card"),
    nr_card: number("nr_card"),
    vl_extra: number("vl_extra"),
    nr_extra: number("nr_extra"),
    vl_closing: number("vl_closing"),
    vl_lowest: number("vl_lowest"),
    dt_lowest: text("dt_lowest"),
  };
}

/**
 * GET /api/cash-flow/month-snapshot?wallet_id=
 * Fetches the month history of a wallet, newest month first.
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
    .from("tbl_month_snapshots")
    .select("*")
    .eq("id_user_wallet", id_user_wallet)
    .order("dt_month", { ascending: false });

  if (error) {
    return NextResponse.json(
      { error: `Failed to fetch month history: ${error.message}` },
      { status: 500 },
    );
  }

  return NextResponse.json(data);
}

/**
 * PUT /api/cash-flow/month-snapshot
 * Saves the current month of the history (creates or replaces it). Months that already ended
 * are closed and refused. The lowest balance only goes down: the saved one stays when lower.
 * Body: MonthSnapshotPayload
 */
export async function PUT(request: Request) {
  const { session, response } = await getRequiredSession();
  if (response) return response;

  const body = (await request.json()) as Record<string, unknown>;
  const payload = readPayload(body);
  const denied = await denyUnlessWalletAccess(
    session.user.id_user,
    [body.id_user_wallet],
    { mode: "own" },
  );
  if (denied) return denied;

  if (!payload) {
    return NextResponse.json(
      {
        error:
          "id_user_wallet, dt_month (YYYY-MM-01), dt_lowest (YYYY-MM-DD), the totals and the "
          + "balances are required",
      },
      { status: 400 },
    );
  }

  if (!isWritableMonth(payload.dt_month, new Date())) {
    return NextResponse.json(
      { error: "Esse mês já fechou e o histórico dele não muda mais." },
      { status: 409 },
    );
  }

  const { data: saved, error: fetchError } = await supabaseAdmin
    .from("tbl_month_snapshots")
    .select("vl_lowest, dt_lowest")
    .eq("id_user_wallet", payload.id_user_wallet)
    .eq("dt_month", payload.dt_month)
    .maybeSingle<{ vl_lowest: number; dt_lowest: string }>();

  if (fetchError) {
    return NextResponse.json(
      { error: `Failed to fetch month history: ${fetchError.message}` },
      { status: 500 },
    );
  }

  const lowest = keepLowest(
    saved && { value: Number(saved.vl_lowest), date: saved.dt_lowest },
    { value: payload.vl_lowest, date: payload.dt_lowest },
  );

  const { data, error } = await supabaseAdmin
    .from("tbl_month_snapshots")
    .upsert(
      { ...payload, vl_lowest: lowest.value, dt_lowest: lowest.date },
      { onConflict: "id_user_wallet,dt_month" },
    )
    .select()
    .single();

  if (error) {
    return NextResponse.json(
      { error: `Failed to save month history: ${error.message}` },
      { status: 500 },
    );
  }

  return NextResponse.json(data);
}
