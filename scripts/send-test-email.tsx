import { writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { render } from "react-email";
import { AccessInviteEmail, type AccessInviteEmailProps } from "../src/emails/access-invite";
import { LOGO_CID_SRC, LOGO_DATA_URI, logoAttachment } from "../src/emails/assets";
import { sendEmail } from "../src/lib/email";

/**
 * Sends the confirmation e-mail with sample data, to check the template and the Resend setup.
 * The link in it does not confirm anything: the token is fake.
 *
 *   npm run email:test -- voce@exemplo.com   sends it through Resend (uses .env.local)
 *   npm run email:test -- --dry-run          only writes the HTML to a temp file
 */
async function main(): Promise<void> {
  try {
    process.loadEnvFile(".env.local");
  } catch {
    // No .env.local: use whatever is already in the environment.
  }

  const args = process.argv.slice(2);
  const dryRun = args.includes("--dry-run");
  const to = args.find((arg) => !arg.startsWith("--"));

  const appUrl = (process.env.APP_URL ?? process.env.NEXTAUTH_URL ?? "http://localhost:3000").replace(
    /\/+$/,
    "",
  );
  const props: AccessInviteEmailProps = {
    confirmUrl: `${appUrl}/confirmar-conta?token=teste-sem-validade`,
    logoSrc: dryRun ? LOGO_DATA_URI : LOGO_CID_SRC,
    roleLabel: "Membro",
    invitedBy: "Igor",
    expiresInDays: 7,
  };

  if (dryRun) {
    const file = join(tmpdir(), "peach-email-teste.html");
    writeFileSync(file, await render(<AccessInviteEmail {...props} />));
    console.log(`HTML gerado (nada foi enviado): ${file}`);
    return;
  }

  if (!to) {
    console.error("Informe o destinatário: npm run email:test -- voce@exemplo.com");
    process.exitCode = 1;
    return;
  }

  console.log(`Enviando de ${process.env.EMAIL_FROM ?? "(EMAIL_FROM vazio)"} para ${to}...`);
  const result = await sendEmail({
    to,
    subject: "[Teste] Confirme sua conta no Peach Organizer",
    template: <AccessInviteEmail {...props} />,
    attachments: [logoAttachment],
  });

  if (result.ok) {
    console.log(`Enviado. Id no Resend: ${result.id}`);
  } else {
    console.error(`Falhou: ${result.error}`);
    process.exitCode = 1;
  }
}

void main();
