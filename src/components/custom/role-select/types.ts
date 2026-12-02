import type { AccessRole, AssignableRole } from "@/helpers/access";

export interface RoleSelectProps {
  /** Current level. "owner" shows locked: it can only change in the database. */
  value: AccessRole;
  onChange: (role: AssignableRole) => void;
  disabled?: boolean;
  /** Accessible name, e.g. "Nível de fulana@gmail.com". */
  ariaLabel: string;
  className?: string;
}
