import { z } from "zod";
import { normalizeEmail } from "@/helpers/access";

/**
 * Parts of the app a group can open. The list lives in code, like the optional modules:
 * a new one only needs an entry here (tbl_groups.ds_modules keeps the keys).
 */
const GROUP_MODULE_KEYS = ["cash_flow", "meal_voucher"] as const;
type GroupModuleKey = (typeof GROUP_MODULE_KEYS)[number];

interface GroupModuleDefinition {
  key: GroupModuleKey;
  title: string;
}

const GROUP_MODULES: GroupModuleDefinition[] = [
  { key: "cash_flow", title: "Fluxo de Caixa" },
  { key: "meal_voucher", title: "Vale-refeição" },
];

/** What a person can do inside a group. */
const GROUP_PERMISSIONS = ["edit", "view"] as const;
type GroupPermission = (typeof GROUP_PERMISSIONS)[number];

/** A member starts "pending" and becomes "accepted" after the e-mail link. */
const GROUP_MEMBER_STATUSES = ["pending", "accepted"] as const;
type GroupMemberStatus = (typeof GROUP_MEMBER_STATUSES)[number];

const PERMISSION_LABELS: Record<GroupPermission, string> = {
  edit: "Pode editar",
  view: "Só visualizar",
};

const PERMISSION_DESCRIPTIONS: Record<GroupPermission, string> = {
  edit: "Altera os valores das pessoas do grupo e cuida do grupo (módulos, nome, pessoas).",
  view: "Vê os valores das pessoas do grupo, sem alterar nada.",
};

const MEMBER_STATUS_LABELS: Record<GroupMemberStatus, string> = {
  pending: "Aguardando confirmação",
  accepted: "Ativo",
};

function isGroupModuleKey(value: unknown): value is GroupModuleKey {
  return typeof value === "string" && (GROUP_MODULE_KEYS as readonly string[]).includes(value);
}

function isGroupPermission(value: unknown): value is GroupPermission {
  return typeof value === "string" && (GROUP_PERMISSIONS as readonly string[]).includes(value);
}

/** Keeps only known keys, without repeats, in the order of GROUP_MODULES. */
function normalizeGroupModules(keys: readonly string[]): GroupModuleKey[] {
  return GROUP_MODULE_KEYS.filter((key) => keys.includes(key));
}

/** Names joined the Portuguese way: "Você, Ana e Bruno". */
function joinNames(names: readonly string[]): string {
  if (names.length <= 1) return names[0] ?? "";
  return `${names.slice(0, -1).join(", ")} e ${names[names.length - 1]}`;
}

const groupEmailSchema = z
  .string()
  .trim()
  .min(1, "Informe o e-mail.")
  .email("E-mail inválido.")
  .transform(normalizeEmail);

const groupNameSchema = z
  .string()
  .trim()
  .min(1, "Dê um nome ao grupo.")
  .max(60, "Use até 60 caracteres.");

const groupModulesSchema = z.array(z.enum(GROUP_MODULE_KEYS)).transform(normalizeGroupModules);

const groupInviteSchema = z.object({
  ds_email: groupEmailSchema,
  ds_permission: z.enum(GROUP_PERMISSIONS),
});

const groupCreateSchema = z.object({
  ds_name: groupNameSchema,
  ds_modules: groupModulesSchema,
  invites: z.array(groupInviteSchema).max(50),
});

const groupUpdateSchema = z
  .object({
    ds_name: groupNameSchema.optional(),
    ds_modules: groupModulesSchema.optional(),
  })
  .refine((body) => body.ds_name !== undefined || body.ds_modules !== undefined, {
    message: "Nada para alterar.",
  });

const groupMemberCreateSchema = groupInviteSchema.extend({ id_group: z.string().uuid() });

type GroupInviteData = z.output<typeof groupInviteSchema>;
type GroupInviteInput = z.input<typeof groupInviteSchema>;
type GroupCreateData = z.output<typeof groupCreateSchema>;
type GroupUpdateData = z.output<typeof groupUpdateSchema>;
type GroupMemberCreateData = z.output<typeof groupMemberCreateSchema>;

export type {
  GroupModuleKey,
  GroupModuleDefinition,
  GroupPermission,
  GroupMemberStatus,
  GroupInviteData,
  GroupInviteInput,
  GroupCreateData,
  GroupUpdateData,
  GroupMemberCreateData,
};
export {
  GROUP_MODULE_KEYS,
  GROUP_MODULES,
  GROUP_PERMISSIONS,
  GROUP_MEMBER_STATUSES,
  PERMISSION_LABELS,
  PERMISSION_DESCRIPTIONS,
  MEMBER_STATUS_LABELS,
  isGroupModuleKey,
  isGroupPermission,
  normalizeGroupModules,
  joinNames,
  groupEmailSchema,
  groupNameSchema,
  groupInviteSchema,
  groupCreateSchema,
  groupUpdateSchema,
  groupMemberCreateSchema,
};
