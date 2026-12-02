import type { ModuleDefinition } from "@/helpers/modules";

export interface ModuleItemProps {
  module: ModuleDefinition;
  enabled: boolean;
  /** True while the switch's new value is being saved, or before the wallet loads. */
  disabled: boolean;
  onToggle: (enabled: boolean) => void;
}
