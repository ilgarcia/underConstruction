import type { ReactElement } from "react";
import { render } from "react-email";
import { Resend, type Attachment } from "resend";

interface SendEmailParams {
  to: string;
  subject: string;
  /** React Email template, rendered to HTML and plain text here. */
  template: ReactElement;
  /** Files sent with the e-mail. Inline images (contentId) are referenced as `cid:<id>`. */
  attachments?: Attachment[];
}

type SendEmailResult = { ok: true; id: string } | { ok: false; error: string };

let client: Resend | null = null;

/** One Resend client per server instance, created on first use. */
function getResend(): Resend | null {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) return null;
  client ??= new Resend(apiKey);
  return client;
}

/**
 * Sends one transactional e-mail through Resend.
 * Needs RESEND_API_KEY and EMAIL_FROM (e.g. "Peach Organizer <nao-responda@peach.seudominio.com>").
 * Never throws: the caller decides what a failed send means.
 */
async function sendEmail({
  to,
  subject,
  template,
  attachments,
}: SendEmailParams): Promise<SendEmailResult> {
  const resend = getResend();
  const from = process.env.EMAIL_FROM;
  if (!resend || !from) {
    return { ok: false, error: "Envio de e-mail não configurado (RESEND_API_KEY / EMAIL_FROM)." };
  }

  try {
    const [html, text] = await Promise.all([
      render(template),
      render(template, { plainText: true }),
    ]);
    const { data, error } = await resend.emails.send({
      from,
      to,
      subject,
      html,
      text,
      attachments,
    });
    if (error || !data) return { ok: false, error: error?.message ?? "Resend não respondeu." };
    return { ok: true, id: data.id };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : "Falha ao enviar o e-mail." };
  }
}

export type { SendEmailParams, SendEmailResult };
export { sendEmail };
