"use server";

import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import { authOptions } from "@/lib/auth";
import { acceptGroupInviteByToken } from "@/lib/group-invite";

/** State of the group invite form, read by useActionState. */
interface AcceptGroupInviteState {
  error: string | null;
}

/**
 * Accepts the group invite behind the token of the e-mail link. The token is the proof,
 * and it only works for the person it was sent to (signed in with that account).
 */
async function acceptGroupInvite(
  _prev: AcceptGroupInviteState,
  formData: FormData,
): Promise<AcceptGroupInviteState> {
  const session = await getServerSession(authOptions);
  const id_user = session?.user?.id_user;
  if (!id_user) return { error: "Entre na sua conta para aceitar o convite." };

  const result = await acceptGroupInviteByToken(formData.get("token"), id_user);

  if (result.state === "wrong_user") {
    return { error: "Este convite foi enviado para outra conta. Entre com o e-mail convidado." };
  }
  if (result.state === "expired") {
    return { error: "Este link expirou. Peça para alguém do grupo reenviar o convite." };
  }
  if (result.state !== "valid") {
    return { error: "Este link não é mais válido. Talvez o convite já tenha sido aceito." };
  }

  redirect(`/groups/${result.id_group}`);
}

export type { AcceptGroupInviteState };
export { acceptGroupInvite };
