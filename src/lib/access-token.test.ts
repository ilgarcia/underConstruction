/**
 * @jest-environment node
 */
import {
  CONFIRM_TOKEN_TTL_DAYS,
  createConfirmToken,
  hashConfirmToken,
  isConfirmTokenShape,
} from "./access-token";

describe("access confirmation token", () => {
  it("creates a URL safe token whose hash matches", () => {
    const { token, hash } = createConfirmToken();
    expect(isConfirmTokenShape(token)).toBe(true);
    expect(hash).toBe(hashConfirmToken(token));
    expect(hash).toMatch(/^[0-9a-f]{64}$/);
  });

  it("never repeats a token", () => {
    expect(createConfirmToken().token).not.toBe(createConfirmToken().token);
  });

  it("expires after the TTL", () => {
    const now = new Date("2026-12-01T12:00:00Z");
    const { expiresAt } = createConfirmToken(now);
    const days = (expiresAt.getTime() - now.getTime()) / (24 * 60 * 60 * 1000);
    expect(days).toBe(CONFIRM_TOKEN_TTL_DAYS);
  });

  it("rejects values that are not tokens", () => {
    expect(isConfirmTokenShape("")).toBe(false);
    expect(isConfirmTokenShape("abc")).toBe(false);
    expect(isConfirmTokenShape(`${"a".repeat(42)}'`)).toBe(false);
    expect(isConfirmTokenShape(null)).toBe(false);
  });
});
