import { createHash, randomBytes } from "node:crypto";

/** How long a confirmation link stays valid. */
const CONFIRM_TOKEN_TTL_DAYS = 7;

interface ConfirmToken {
  /** Goes in the link. Never stored. */
  token: string;
  /** SHA-256 of the token, stored in tbl_allowed_users.ds_confirm_token_hash. */
  hash: string;
  expiresAt: Date;
}

/** SHA-256 (hex) of a confirmation token, the only form the database keeps. */
function hashConfirmToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

/** A new random token (256 bits, URL safe) with its hash and expiry. */
function createConfirmToken(now: Date = new Date()): ConfirmToken {
  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(now.getTime() + CONFIRM_TOKEN_TTL_DAYS * 24 * 60 * 60 * 1000);
  return { token, hash: hashConfirmToken(token), expiresAt };
}

/** Rejects anything that cannot be a token before touching the database. */
function isConfirmTokenShape(value: unknown): value is string {
  return typeof value === "string" && /^[A-Za-z0-9_-]{43}$/.test(value);
}

export type { ConfirmToken };
export { CONFIRM_TOKEN_TTL_DAYS, hashConfirmToken, createConfirmToken, isConfirmTokenShape };
