"use server";

import { redirect } from "next/navigation";
import { confirmAccessByToken } from "@/lib/access-confirmation";

/** State of the confirmation form, read by useActionState. */
interface ConfirmAccountState {
  error: string | null;
}

/**
 * Confirms the account behind the token of the e-mail link.
 * Public on purpose: the token itself is the proof (256 random bits, single use, 7 days).
 */
async function confirmAccount(
  _prev: ConfirmAccountState,
  formData: FormData,
): Promise<ConfirmAccountState> {
  const result = await confirmAccessByToken(formData.get("token"));

  if (result.state === "expired") {
    return { error: "Este link expirou. Peça para quem liberou o acesso reenviar o e-mail." };
  }
  if (result.state !== "valid") {
    return { error: "Este link não é mais válido. Talvez a conta já tenha sido confirmada." };
  }

  redirect("/confirmar-conta?status=confirmada");
}

export type { ConfirmAccountState };
export { confirmAccount };
