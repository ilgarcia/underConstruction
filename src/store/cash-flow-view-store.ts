import { create } from "zustand";
import type { CashFlowViewSelection } from "@/hooks/cash-flow-view/types";

interface CashFlowViewState {
  /** Whose Fluxo de Caixa the page shows (the picker at the top). */
  selection: CashFlowViewSelection;
  setSelection: (selection: CashFlowViewSelection) => void;
}

const useCashFlowViewStore = create<CashFlowViewState>((set) => ({
  selection: { kind: "self" },
  setSelection: (selection) => set({ selection }),
}));

export { useCashFlowViewStore };
