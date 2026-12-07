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

interface GroupInviteEmailProps {
  /** Link that accepts the invite (carries the one-time token). */
  confirmUrl: string;
  /** Logo `src`: LOGO_CID_SRC when sending (inline attachment), LOGO_DATA_URI in previews. */
  logoSrc: string;
  groupName: string;
  /** Permission already as a label ("Pode editar", "Só visualizar"). */
  permissionLabel: string;
  /** Name (or e-mail) of who invited. */
  invitedBy: string;
  /** How many days the link stays valid. */
  expiresInDays: number;
}

/**
 * E-mail sent when someone invites a person to a group on /groups.
 * Same look as the access invite: dark card, peach accent, no rounded corners.
 */
function GroupInviteEmail({
  confirmUrl,
  logoSrc,
  groupName,
  permissionLabel,
  invitedBy,
  expiresInDays,
}: GroupInviteEmailProps) {
  return (
    <Html lang="pt-BR">
      <Tailwind config={emailTailwindConfig}>
        <Head>
          <meta name="color-scheme" content="dark" />
          <meta name="supported-color-schemes" content="dark" />
          <link
            href="https://fonts.googleapis.com/css2?family=Manrope:wght@400;600;700;800&display=swap"
            rel="stylesheet"
          />
        </Head>
        <Preview>{`${invitedBy} convidou você para o grupo ${groupName}`}</Preview>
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
            </Section>

            <Section className="px-10 pt-8">
              <Heading as="h1" className="m-0 text-[20px] font-bold leading-[28px]">
                Convite para o grupo {groupName}
              </Heading>
              <Text className="m-0 mt-3 text-[14px] leading-[22px] text-muted-foreground">
                <span className="font-semibold text-foreground">{invitedBy}</span> convidou você
                para o grupo <span className="font-semibold text-foreground">{groupName}</span>{" "}
                com a permissão{" "}
                <span className="font-semibold text-foreground">{permissionLabel}</span>.
                Confirme para entrar no grupo.
              </Text>
            </Section>

            <Section className="px-10 pt-6">
              <Button
                href={confirmUrl}
                className="box-border block w-full bg-primary px-5 py-[14px] text-center text-[14px] font-semibold text-primary-foreground"
              >
                Entrar no grupo
              </Button>
              <Text className="m-0 mt-3 text-center text-[12px] text-muted-foreground">
                O link vale por {expiresInDays} dias e só pode ser usado uma vez.
              </Text>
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
                você não entra no grupo.
              </Text>
            </Section>
          </Container>
        </Body>
      </Tailwind>
    </Html>
  );
}

/** Sample data for `npm run email:dev`. */
GroupInviteEmail.PreviewProps = {
  confirmUrl: "http://localhost:3000/groups/invite?token=exemplo-de-token",
  logoSrc: LOGO_DATA_URI,
  groupName: "Casa",
  permissionLabel: "Pode editar",
  invitedBy: "Igor",
  expiresInDays: 7,
} satisfies GroupInviteEmailProps;

export type { GroupInviteEmailProps };
export { GroupInviteEmail };
export default GroupInviteEmail;
