import {
  accessCreateSchema,
  accessUpdateSchema,
  canManageAccess,
  isAccessRole,
  isAssignableRole,
  normalizeEmail,
  ROLE_LABELS,
} from "./access";

describe("normalizeEmail", () => {
  it("trims and lowercases", () => {
    expect(normalizeEmail("  Fulana@Gmail.COM ")).toBe("fulana@gmail.com");
  });
});

describe("roles", () => {
  it("knows the three levels and their names", () => {
    expect(isAccessRole("owner")).toBe(true);
    expect(isAccessRole("admin")).toBe(true);
    expect(isAccessRole("user")).toBe(true);
    expect(isAccessRole("root")).toBe(false);
    expect(ROLE_LABELS).toEqual({
      owner: "Proprietário",
      admin: "Administrador",
      user: "Membro",
    });
  });

  it("never lets the screen assign the owner level", () => {
    expect(isAssignableRole("owner")).toBe(false);
    expect(isAssignableRole("admin")).toBe(true);
    expect(isAssignableRole("user")).toBe(true);
  });

  it("lets owners and administrators manage access", () => {
    expect(canManageAccess("owner")).toBe(true);
    expect(canManageAccess("admin")).toBe(true);
    expect(canManageAccess("user")).toBe(false);
    expect(canManageAccess(undefined)).toBe(false);
  });
});

describe("accessCreateSchema", () => {
  it("normalizes the e-mail", () => {
    const parsed = accessCreateSchema.parse({ ds_email: " Noiva@Gmail.com", ds_role: "user" });
    expect(parsed).toEqual({ ds_email: "noiva@gmail.com", ds_role: "user" });
  });

  it("rejects an invalid e-mail and the owner level", () => {
    expect(accessCreateSchema.safeParse({ ds_email: "noiva", ds_role: "user" }).success).toBe(
      false,
    );
    expect(
      accessCreateSchema.safeParse({ ds_email: "a@b.com", ds_role: "owner" }).success,
    ).toBe(false);
  });
});

describe("accessUpdateSchema", () => {
  const id = "7f1f0f4e-2c1a-4b7e-9d55-3f1d2a6b8c90";

  it("needs at least one change", () => {
    expect(accessUpdateSchema.safeParse({ id_allowed_user: id }).success).toBe(false);
    expect(accessUpdateSchema.safeParse({ id_allowed_user: id, ds_role: "admin" }).success).toBe(
      true,
    );
  });

  it("only allows granting or revoking access, never promoting to owner", () => {
    expect(
      accessUpdateSchema.safeParse({ id_allowed_user: id, ds_invite_status: "pending" }).success,
    ).toBe(false);
    expect(
      accessUpdateSchema.safeParse({ id_allowed_user: id, ds_role: "owner" }).success,
    ).toBe(false);
    expect(
      accessUpdateSchema.safeParse({ id_allowed_user: id, ds_invite_status: "revoked" }).success,
    ).toBe(true);
  });
});
