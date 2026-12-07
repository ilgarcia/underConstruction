import type { GroupModuleKey } from "@/helpers/groups";

export interface ModuleChipsProps {
  /** Modules turned on. */
  value: GroupModuleKey[];
  onChange: (next: GroupModuleKey[]) => void;
  /** Read only: the chips show the state but do not toggle. */
  disabled?: boolean;
  /** Text above the chips (default "Módulos que o grupo acessa"). */
  label?: string;
}
