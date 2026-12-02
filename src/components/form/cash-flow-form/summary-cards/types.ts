import type * as React from "react";
import type { PanelKey } from "../types";

export interface SummaryCardsProps {
  openPanel: PanelKey | null;
  onToggle: (panel: PanelKey) => void;
  /** Detail box of the open card. On phones it shows right below that card; from sm up, below all cards. */
  details?: React.ReactNode;
}
