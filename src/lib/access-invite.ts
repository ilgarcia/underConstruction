import { createElement } from "react";
import { AccessInviteEmail } from "@/emails/access-invite";
import { LOGO_CID_SRC, logoAttachment } from "@/emails/assets";
import { ROLE_LABELS, type AssignableRole } from "@/helpers/access";
import { CONFIRM_TOKEN_TTL_DAYS, createConfirmToken } from "@/lib/access-token";
import { sendEmail } from "@/lib/email";
import { supabaseAdmin } from "@/lib/supabase";

interface IssueInviteParams {
  id_allowed_user: string;
  ds_email: string;
  ds_role: AssignableRole;
  /** Name (or e-mail) of the admin, shown in the e-mail. */
  invitedBy: string;
}

interface IssueInviteResult {
  email_sent: boolean;
  /** Why the e-mail did not go out, for the admin's toast. */
  email_error: string | null;
}

/** Public URL of the app. NEXTAUTH_URL is already required by the login. */
function getAppUrl(): string {
  const url = process.env.APP_URL ?? process.env.NEXTAUTH_URL ?? "http://localhost:3000";
  return url.replace(/\/+$/, "");
}

/**
 * Creates a new confirmation link for a pending access and e-mails it.
 * A new link replaces the previous one, so only the latest e-mail works.
 */
async function issueAccessInvite({
  id_allowed_user,
  ds_email,
  ds_role,
  invitedBy,
}: IssueInviteParams): Promise<IssueInviteResult> {
  const { token, hash, expiresAt } = createConfirmToken();

  const { error } = await supabaseAdmin
    .from("tbl_allowed_users")
    .update({
      ds_confirm_token_hash: hash,
      dt_confirm_expires: expiresAt.toISOString(),
      dt_invite_sent: new Date().toISOString(),
    })
    .eq("id_allowed_user", id_allowed_user);

  if (error) return { email_sent: false, email_error: `Falha ao gerar o link: ${error.message}` };

  const appUrl = getAppUrl();
  const confirmUrl = `${appUrl}/confirmar-conta?token=${encodeURIComponent(token)}`;

  const result = await sendEmail({
    to: ds_email,
    subject: "Confirme sua conta no Peach Organizer",
    template: createElement(AccessInviteEmail, {
      confirmUrl,
      logoSrc: LOGO_CID_SRC,
      roleLabel: ROLE_LABELS[ds_role],
      invitedBy,
      expiresInDays: CONFIRM_TOKEN_TTL_DAYS,
    }),
    attachments: [logoAttachment],
  });

  if (!result.ok) {
    console.error(`Falha ao enviar o convite para ${ds_email}:`, result.error);
    return { email_sent: false, email_error: result.error };
  }
  return { email_sent: true, email_error: null };
}

export type { IssueInviteParams, IssueInviteResult };
export { getAppUrl, issueAccessInvite };
