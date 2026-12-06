import { createHash, randomBytes, randomUUID } from "node:crypto";

export const newId = (): string => randomUUID();

export const randomToken = (bytes = 32): string => randomBytes(bytes).toString("base64url");

export const sha256 = (value: string): string => createHash("sha256").update(value).digest("hex");

export const idempotencyKey = (...parts: string[]): string => sha256(parts.join(":")).slice(0, 40);

export const orderNumber = (sequence: number): string =>
  `SO-${new Date().getUTCFullYear()}-${String(sequence).padStart(5, "0")}`;
