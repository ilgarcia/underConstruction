import {
  GROUP_MODULE_KEYS,
  groupCreateSchema,
  groupUpdateSchema,
  joinNames,
  normalizeGroupModules,
} from "./groups";

describe("joinNames", () => {
  it("joins with commas and a final \"e\"", () => {
    expect(joinNames([])).toBe("");
    expect(joinNames(["Você"])).toBe("Você");
    expect(joinNames(["Você", "Ana"])).toBe("Você e Ana");
    expect(joinNames(["Você", "Ana", "Bruno"])).toBe("Você, Ana e Bruno");
  });
});

describe("normalizeGroupModules", () => {
  it("drops unknown keys and repeats, keeping the list order", () => {
    expect(normalizeGroupModules(["meal_voucher", "x", "cash_flow", "meal_voucher"])).toEqual([
      "cash_flow",
      "meal_voucher",
    ]);
  });
});

describe("groupCreateSchema", () => {
  it("trims the name and lowercases invite e-mails", () => {
    const parsed = groupCreateSchema.parse({
      ds_name: "  Casa ",
      ds_modules: [...GROUP_MODULE_KEYS],
      invites: [{ ds_email: " Ana@Exemplo.com ", ds_permission: "view" }],
    });
    expect(parsed.ds_name).toBe("Casa");
    expect(parsed.invites[0].ds_email).toBe("ana@exemplo.com");
  });

  it("refuses an empty name and an unknown permission", () => {
    expect(
      groupCreateSchema.safeParse({ ds_name: " ", ds_modules: [], invites: [] }).success,
    ).toBe(false);
    expect(
      groupCreateSchema.safeParse({
        ds_name: "Casa",
        ds_modules: [],
        invites: [{ ds_email: "a@b.com", ds_permission: "admin" }],
      }).success,
    ).toBe(false);
  });
});

describe("groupUpdateSchema", () => {
  it("needs something to change", () => {
    expect(groupUpdateSchema.safeParse({}).success).toBe(false);
    expect(groupUpdateSchema.safeParse({ ds_modules: ["cash_flow"] }).success).toBe(true);
  });
});
