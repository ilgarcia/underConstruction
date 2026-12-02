import type { Metadata } from "next";
import { LoginButton, Logo } from "@/components/custom";
import { ConfirmAccountForm } from "@/components/form/confirm-account-form";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { findInviteByToken } from "@/lib/access-confirmation";

export const metadata: Metadata = {
  title: "Confirmar conta · Peach Organizer",
  robots: { index: false, follow: false },
};

interface ConfirmPageProps {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}

const MESSAGES = {
  invalid: {
    title: "Link inválido",
    description:
      "Este link não é mais válido. Talvez a conta já tenha sido confirmada: tente entrar.",
  },
  expired: {
    title: "Link expirado",
    description: "Peça para quem liberou o seu acesso reenviar o e-mail de confirmação.",
  },
  confirmed: {
    title: "Conta confirmada",
    description: "Tudo certo. Agora é só entrar com a conta Google deste e-mail.",
  },
} as const;

/** Landing page of the confirmation e-mail: /confirmar-conta?token=... */
export default async function ConfirmAccountPage({ searchParams }: ConfirmPageProps) {
  const { token, status } = await searchParams;
  const isConfirmed = status === "confirmada";
  const invite = isConfirmed ? null : await findInviteByToken(token);

  const message = isConfirmed
    ? MESSAGES.confirmed
    : invite && invite.state !== "valid"
      ? MESSAGES[invite.state]
      : { title: "Confirmar conta", description: "Falta só um passo." };

  return (
    <div className="flex min-h-screen flex-1 flex-col items-center justify-center bg-linear-to-br from-background to-secondary/50 p-4 font-sans text-foreground">
      <Card className="w-full max-w-md rounded-none border-border/40 bg-card/60 backdrop-blur-2xl">
        <CardHeader className="flex flex-col items-center pb-0 pt-10 text-center">
          <Logo className="mb-6 h-16 w-16" />
          <CardTitle className="mb-2 text-2xl font-extrabold tracking-tight text-primary">
            {message.title}
          </CardTitle>
          <CardDescription className="text-sm text-muted-foreground">
            {message.description}
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col items-center gap-6 pb-10 pt-8">
          {invite?.state === "valid" && typeof token === "string" ? (
            <ConfirmAccountForm token={token} email={invite.ds_email} />
          ) : (
            <div className="w-full [&>button]:h-12 [&>button]:w-full [&>button]:rounded-none [&>button]:bg-primary [&>button]:font-medium [&>button]:text-primary-foreground">
              <LoginButton />
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
