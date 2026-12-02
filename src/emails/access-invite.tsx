import {
  Body,
  Button,
  Container,
  Head,
  Heading,
  Hr,
  Html,
  Img,
  Link,
  Preview,
  Section,
  Tailwind,
  Text,
} from "react-email";
import { LOGO_DATA_URI } from "./assets";
import { emailTailwindConfig } from "./theme";

interface AccessInviteEmailProps {
  /** Link that confirms the account (carries the one-time token). */
  confirmUrl: string;
  /** Logo `src`: LOGO_CID_SRC when sending (inline attachment), LOGO_DATA_URI in previews. */
  logoSrc: string;
  /** Level the admin picked, already as a label ("Membro", "Administrador"). */
  roleLabel: string;
  /** Name (or e-mail) of who gave the access. */
  invitedBy: string;
  /** How many days the link stays valid. */
  expiresInDays: number;
}

/**
 * E-mail sent when an administrator gives someone access on /admin.
 * Same look as the app's dark theme: dark card, peach accent, no rounded corners.
 */
function AccessInviteEmail({
  confirmUrl,
  logoSrc,
  roleLabel,
  invitedBy,
  expiresInDays,
}: AccessInviteEmailProps) {
  return (
    <Html lang="pt-BR">
      <Tailwind config={emailTailwindConfig}>
        <Head>
          <meta name="color-scheme" content="dark" />
          <meta name="supported-color-schemes" content="dark" />
          {/* Same font as the app. Gmail ignores web fonts and falls back to Segoe UI/Helvetica. */}
          <link
            href="https://fonts.googleapis.com/css2?family=Manrope:wght@400;600;700;800&display=swap"
            rel="stylesheet"
          />
        </Head>
        <Preview>Confirme seu e-mail para ativar sua conta no Peach Organizer</Preview>
        <Body className="m-0 bg-background px-3 py-10 font-sans text-foreground">
          <Container className="mx-auto max-w-[480px] border border-solid border-border bg-card">
            <Section className="px-10 pt-10 text-center">
              <Img
                src={logoSrc}
                width="56"
                height="56"
                alt="Peach Organizer"
                className="mx-auto"
              />
              <Text className="m-0 mt-5 text-[26px] font-extrabold leading-[32px] text-primary">
                Peach Organizer
              </Text>
              <Text className="m-0 mt-1 text-[14px] text-muted-foreground">
                O seu organizador pessoal, do seu jeito.
              </Text>
            </Section>

            <Section className="px-10 pt-8">
              <Heading as="h1" className="m-0 text-[20px] font-bold leading-[28px]">
                Seu acesso foi liberado
              </Heading>
              <Text className="m-0 mt-3 text-[14px] leading-[22px] text-muted-foreground">
                <span className="font-semibold text-foreground">{invitedBy}</span> liberou o
                seu acesso ao Peach Organizer como{" "}
                <span className="font-semibold text-foreground">{roleLabel}</span>. Confirme
                este e-mail para ativar a sua conta.
              </Text>
            </Section>

            <Section className="px-10 pt-6">
              <Button
                href={confirmUrl}
                className="box-border block w-full bg-primary px-5 py-[14px] text-center text-[14px] font-semibold text-primary-foreground"
              >
                Confirmar minha conta
              </Button>
              <Text className="m-0 mt-3 text-center text-[12px] text-muted-foreground">
                O link vale por {expiresInDays} dias e só pode ser usado uma vez.
              </Text>
            </Section>

            <Section className="px-10 pt-6">
              <Section className="bg-muted px-4 py-3">
                <Text className="m-0 text-[12px] leading-[20px] text-muted-foreground">
                  <span className="font-semibold text-foreground">Depois de confirmar</span>,
                  entre com a conta Google deste e-mail. Seus dados começam vazios e são só
                  seus: ninguém mais vê as suas finanças.
                </Text>
              </Section>
            </Section>

            <Section className="px-10 pb-10 pt-6">
              <Hr className="m-0 w-full border-0 border-t border-solid border-t-border" />
              <Text className="m-0 mt-5 text-[12px] leading-[20px] text-muted-foreground">
                O botão não funciona? Copie e cole este endereço no navegador:
              </Text>
              <Link href={confirmUrl} className="break-all text-[12px] text-primary">
                {confirmUrl}
              </Link>
              <Text className="m-0 mt-5 text-[12px] leading-[20px] text-muted-foreground">
                Se você não esperava este convite, pode ignorar este e-mail. Sem a confirmação,
                nenhuma conta é ativada.
              </Text>
            </Section>
          </Container>
        </Body>
      </Tailwind>
    </Html>
  );
}

/** Sample data for `npm run email:dev`. */
AccessInviteEmail.PreviewProps = {
  confirmUrl: "http://localhost:3000/confirmar-conta?token=exemplo-de-token",
  logoSrc: LOGO_DATA_URI,
  roleLabel: "Membro",
  invitedBy: "Igor",
  expiresInDays: 7,
} satisfies AccessInviteEmailProps;

export type { AccessInviteEmailProps };
export { AccessInviteEmail };
export default AccessInviteEmail;
