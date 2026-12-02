/**
 * Optional modules the user turns on in the Módulos page. The list lives in code, so a new
 * module only needs an entry here (the table stores one row per wallet and module key).
 */
type ModuleKey = "meal_voucher" | "groups";

interface ModuleDefinition {
  key: ModuleKey;
  title: string;
  description: string;
  /** "soon" shows the module as "Em breve", without a switch. */
  status: "available" | "soon";
}

const MODULES: ModuleDefinition[] = [
  {
    key: "meal_voucher",
    title: "Vale-refeição",
    description:
      "Saldo, crédito e quanto dá para gastar por dia. Aparece no Fluxo de Caixa, fora da projeção.",
    status: "available",
  },
  {
    key: "groups",
    title: "Grupos",
    description: "Dividir contas com outras pessoas.",
    status: "soon",
  },
];

/** True when the key names a module that can be turned on today. */
function isAvailableModule(key: unknown): key is ModuleKey {
  return MODULES.some((module) => module.key === key && module.status === "available");
}

export type { ModuleKey, ModuleDefinition };
export { MODULES, isAvailableModule };
