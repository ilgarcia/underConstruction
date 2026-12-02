import type { Metadata } from "next";
import { getServerSession } from "next-auth";
import { notFound } from "next/navigation";
import { Page } from "@/components/custom";
import { AccessForm } from "@/components/form";
import { authOptions } from "@/lib/auth";
import { getUserAccess } from "@/lib/access";
import { canManageAccess } from "@/helpers/access";

export const metadata: Metadata = {
  title: "Administração",
};

export default async function AdminPage() {
  const session = await getServerSession(authOptions);

  // O nível vem do banco, não do token: quem deixou de ser admin perde a tela na hora
  const access = await getUserAccess(session?.user?.email);
  if (!access || !canManageAccess(access.ds_role)) {
    notFound();
  }

  return (
    <Page
      title="Administração"
      subtitle="Quem pode entrar no Peach Organizer e com qual nível."
      showOptions={false}
    >
      <AccessForm />
    </Page>
  );
}
