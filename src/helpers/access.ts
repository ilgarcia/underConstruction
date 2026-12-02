import { z } from "zod";

/**
 * Levels stored in tbl_users.ds_role, from highest to lowest.
 * "owner" is only ever set straight in the database: the app never writes it and
 * refuses to change a row that has it.
 */
const ACCESS_ROLES = ["owner", "admin", "user"] as const;
type AccessRole = (typeof ACCESS_ROLES)[number];

/** Levels an administrator can pick on screen. */
const ASSIGNABLE_ROLES = ["admin", "user"] as const;
type AssignableRole = (typeof ASSIGNABLE_ROLES)[number];

/** Statuses stored in tbl_allowed_users.ds_invite_status. Login only accepts "accepted". */
const ACCESS_STATUSES = ["pending", "accepted", "revoked"] as const;
type AccessStatus = (typeof ACCESS_STATUSES)[number];

const ROLE_LABELS: Record<AccessRole, string> = {
  owner: "Proprietário",
  admin: "Administrador",
  user: "Membro",
};

const ROLE_DESCRIPTIONS: Record<AccessRole, string> = {
  owner: "Definido só pelo banco de dados. Ninguém altera pela tela.",
  admin: "Usa o sistema e libera o acesso de outras pessoas.",
  user: "Usa o sistema, sem acesso à administração.",
};

const STATUS_LABELS: Record<AccessStatus, string> = {
  pending: "Aguardando confirmação",
  accepted: "Com acesso",
  revoked: "Acesso removido",
};

/** E-mails are compared in lowercase everywhere (the database enforces it). */
function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

function isAccessRole(value: unknown): value is AccessRole {
  return typeof value === "string" && (ACCESS_ROLES as readonly string[]).includes(value);
}

function isAssignableRole(value: unknown): value is AssignableRole {
  return typeof value === "string" && (ASSIGNABLE_ROLES as readonly string[]).includes(value);
}

/** Owners and administrators can open the administration. */
function canManageAccess(role: unknown): boolean {
  return role === "owner" || role === "admin";
}

const emailSchema = z
  .string()
  .trim()
  .min(1, "Informe o e-mail.")
  .email("E-mail inválido.")
  .transform(normalizeEmail);

const accessCreateSchema = z.object({
  ds_email: emailSchema,
  ds_role: z.enum(ASSIGNABLE_ROLES),
});

const accessUpdateSchema = z
  .object({
    id_allowed_user: z.string().uuid(),
    ds_role: z.enum(ASSIGNABLE_ROLES).optional(),
    ds_invite_status: z.enum(["accepted", "revoked"]).optional(),
  })
  .refine((body) => body.ds_role !== undefined || body.ds_invite_status !== undefined, {
    message: "Nada para alterar.",
  });

type AccessCreateInput = z.input<typeof accessCreateSchema>;
type AccessCreateData = z.output<typeof accessCreateSchema>;
type AccessUpdateData = z.output<typeof accessUpdateSchema>;

export type {
  AccessRole,
  AssignableRole,
  AccessStatus,
  AccessCreateInput,
  AccessCreateData,
  AccessUpdateData,
};
export {
  ACCESS_ROLES,
  ASSIGNABLE_ROLES,
  ACCESS_STATUSES,
  ROLE_LABELS,
  ROLE_DESCRIPTIONS,
  STATUS_LABELS,
  normalizeEmail,
  isAccessRole,
  isAssignableRole,
  canManageAccess,
  accessCreateSchema,
  accessUpdateSchema,
};
