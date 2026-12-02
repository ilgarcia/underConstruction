import type { Metadata } from "next";
import { Page } from "@/components/custom";
import { ModulesForm } from "@/components/form";

export const metadata: Metadata = {
  title: "Módulos",
};

export default function ModulesPage() {
  return (
    <Page
      title="Módulos"
      subtitle="Recursos opcionais do Peach Organizer. Os dados de cada um ficam na tela onde ele aparece."
      showOptions={false}
    >
      <ModulesForm />
    </Page>
  );
}
