import { getServerSession, Session } from "next-auth";
import { authOptions } from "@/lib/auth";
import { NextResponse } from "next/server";
import { getUserAccess } from "@/lib/access";
import { canManageAccess } from "@/helpers/access";

/**
 * Returns the session if the user is authenticated, 
 * otherwise returns a 401 Unauthorized response.
 */
export async function getRequiredSession() {
  const session = (await getServerSession(authOptions)) as Session & {
    user: { id_user: string };
  };

  if (!session?.user?.id_user) {
    return {
      session: null,
      response: NextResponse.json({ error: "Unauthorized" }, { status: 401 }),
    };
  }

  return { session, response: null };
}

/**
 * Like getRequiredSession, but only for owners and administrators. The level is read
 * from the database on every call (not from the token), so a demoted admin is refused
 * at once. Returns the caller's level for the rules about who can change whom.
 */
export async function getRequiredAdminSession() {
  const { session, response } = await getRequiredSession();
  if (response) return { session: null, access: null, response };

  const access = await getUserAccess(session.user.email);
  if (!access || !canManageAccess(access.ds_role)) {
    return {
      session: null,
      access: null,
      response: NextResponse.json(
        { error: "Só administradores podem fazer isso." },
        { status: 403 },
      ),
    };
  }

  return { session, access, response: null };
}
