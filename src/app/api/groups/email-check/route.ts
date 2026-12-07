import { NextResponse } from "next/server";
import { getRequiredSession } from "@/lib/api-auth";
import { getUserAccess } from "@/lib/access";
import { normalizeEmail } from "@/helpers/access";
import { groupEmailSchema } from "@/helpers/groups";
import type { GroupEmailCheckResult } from "@/hooks/groups/types";

/**
 * GET /api/groups/email-check?email=
 * Whether an e-mail has an active account, so the "Novo grupo" form can refuse it before
 * the group is created. Only people with an account can be invited to a group.
 */
async function GET(request: Request) {
  const { session, response } = await getRequiredSession();
  if (response) return response;

  const { searchParams } = new URL(request.url);
  const parsed = groupEmailSchema.safeParse(searchParams.get("email") ?? "");
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "E-mail inválido." },
      { status: 400 },
    );
  }

  if (parsed.data === normalizeEmail(session.user.email ?? "")) {
    return NextResponse.json({ error: "Esse é o seu e-mail." }, { status: 400 });
  }

  const access = await getUserAccess(parsed.data);
  const body: GroupEmailCheckResult = { ds_email: parsed.data, exists: access !== null };
  return NextResponse.json(body);
}

export { GET };
