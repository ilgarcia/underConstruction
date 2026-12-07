import type { GroupPermission } from "@/helpers/groups";

export interface PermissionSelectProps {
  value: GroupPermission;
  onChange: (permission: GroupPermission) => void;
  disabled?: boolean;
  /** Accessible name, e.g. "Permissão do convite". */
  ariaLabel: string;
  className?: string;
}
