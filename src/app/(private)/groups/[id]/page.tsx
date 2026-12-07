import type { Metadata } from "next";
import { getServerSession } from "next-auth";
import { notFound } from "next/navigation";
import { Page } from "@/components/custom";
import { GroupForm } from "@/components/form";
import { authOptions } from "@/lib/auth";
import { loadGroupDetail } from "@/lib/group-members";

export const metadata: Metadata = {
  title: "Grupo",
};

interface GroupPageProps {
  params: Promise<{ id: string }>;
}

/** Screen of one group. Only its active members get here; anyone else sees a 404. */
export default async function GroupPage({ params }: GroupPageProps) {
  const { id } = await params;
  const session = await getServerSession(authOptions);
  const selfId = session?.user?.id_user;
  if (!selfId) notFound();

  const group = await loadGroupDetail(id, selfId).catch(() => null);
  const self = group?.members.find((member) => member.is_self);
  if (!group || self?.ds_status !== "accepted") notFound();

  return (
    <Page
      title={group.ds_name}
      subtitle={group.is_creator ? "Você criou este grupo." : `Criado por ${group.creator_name}.`}
      showOptions={false}
      breadcrumbs={[{ label: "Grupos", href: "/groups" }, { label: group.ds_name }]}
    >
      <GroupForm idGroup={group.id_group} />
    </Page>
  );
}
