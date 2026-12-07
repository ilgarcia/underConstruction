import { CashFlowViewSelect, Page } from "@/components/custom";
import { CashFlowForm } from "@/components/form";

export default function CashFlowPage() {
  return (
    <Page title="Fluxo de Caixa" actions={<CashFlowViewSelect />}>
      <CashFlowForm />
    </Page>
  );
}
