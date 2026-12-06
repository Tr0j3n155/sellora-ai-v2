import { createHmac, timingSafeEqual } from "node:crypto";
import { randomToken, sha256 } from "@/lib/ids";

export const SESSION_COOKIE = "sellora_session";
export const SESSION_TTL_DAYS = 30;

const secret = (): string => {
  const value = process.env.SESSION_SECRET;
  if (!value || value.length < 32) throw new Error("SESSION_SECRET must be at least 32 characters");
  return value;
};

const sign = (payload: string): string => createHmac("sha256", secret()).update(payload).digest("base64url");

export type SessionToken = { token: string; tokenHash: string; expiresAt: Date };

export const mintSessionToken = (): SessionToken => {
  const raw = randomToken(32);
  const expiresAt = new Date(Date.now() + SESSION_TTL_DAYS * 24 * 60 * 60 * 1000);
  const token = `${raw}.${sign(raw)}`;
  return { token, tokenHash: sha256(token), expiresAt };
};

export const verifySessionToken = (token: string): boolean => {
  const [raw, signature] = token.split(".");
  if (!raw || !signature) return false;
  const expected = sign(raw);
  const a = Buffer.from(signature);
  const b = Buffer.from(expected);
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
};

export const sessionCookieOptions = (expiresAt: Date) => ({
  httpOnly: true,
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
  path: "/",
  expires: expiresAt,
});
