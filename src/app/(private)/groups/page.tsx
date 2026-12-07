import type { Metadata } from "next";
import { Page } from "@/components/custom";
import { GroupsForm } from "@/components/form";

export const metadata: Metadata = {
  title: "Grupos",
};

const SUBTITLE =
  "Compartilhe o Peach Organizer com outras pessoas. Cada uma continua com os próprios dados.";

export default function GroupsPage() {
  return (
    <Page
      title="Grupos"
      subtitle={SUBTITLE}
      showOptions={false}
    >
      <GroupsForm />
    </Page>
  );
}
