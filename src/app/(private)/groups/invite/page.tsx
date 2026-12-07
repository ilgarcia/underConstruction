import type { Metadata } from "next";
import Link from "next/link";
import { Page, Paper } from "@/components/custom";
import { GroupInviteForm } from "@/components/form";
import { findGroupInviteByToken } from "@/lib/group-invite";

export const metadata: Metadata = {
  title: "Convite de grupo",
  robots: { index: false, follow: false },
};

interface GroupInvitePageProps {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}

const MESSAGES = {
  invalid: "Este link não é mais válido. Talvez o convite já tenha sido aceito ou cancelado.",
  expired: "Este link expirou. Peça para alguém do grupo reenviar o convite.",
} as const;

/** Landing page of the group invite e-mail: /groups/invite?token=... (needs login). */
export default async function GroupInvitePage({ searchParams }: GroupInvitePageProps) {
  const { token } = await searchParams;
  const invite = await findGroupInviteByToken(token);

  return (
    <Page
      title="Convite de grupo"
      showOptions={false}
      breadcrumbs={[{ label: "Grupos", href: "/groups" }, { label: "Convite" }]}
    >
      <Paper className="max-w-xl">
        {invite.state === "valid" && typeof token === "string" ? (
          <GroupInviteForm token={token} groupName={invite.ds_group_name} />
        ) : (
          <div className="flex flex-col gap-4">
            <p className="text-sm text-muted-foreground">
              {invite.state === "expired" ? MESSAGES.expired : MESSAGES.invalid}
            </p>
            <Link href="/groups" className="text-sm font-semibold text-foreground underline">
              Ver meus grupos
            </Link>
          </div>
        )}
      </Paper>
    </Page>
  );
}
