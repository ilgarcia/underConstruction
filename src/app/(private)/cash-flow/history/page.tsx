import { Page } from "@/components/custom";
import { CashFlowHistoryForm } from "@/components/form";

export default function CashFlowHistoryPage() {
  return (
    <Page
      title="Histórico"
      subtitle="Como cada mês fechou: o que entrou, o que saiu e o saldo final"
      breadcrumbs={[{ label: "Fluxo de Caixa", href: "/cash-flow" }, { label: "Histórico" }]}
    >
      <CashFlowHistoryForm />
    </Page>
  );
}
