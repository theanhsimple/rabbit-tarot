/**
 * Invitation codes: 12 characters of Crockford base32 (60 bits), shown as
 * XXXX-XXXX-XXXX. Only the sha256 of a code is stored; the code itself is
 * shown once when it is created and lives in the player's httpOnly cookie.
 */
import { createHash, randomBytes } from "node:crypto";

const ALPHABET = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";

export function generateAccessCode(): string {
  const bytes = randomBytes(12);
  let out = "";
  for (const b of bytes) out += ALPHABET[b & 31];
  return `${out.slice(0, 4)}-${out.slice(4, 8)}-${out.slice(8, 12)}`;
}

/** Uppercases, drops separators and maps look-alike letters (I/L→1, O→0). */
export function normalizeAccessCode(input: string): string | null {
  const raw = input
    .toUpperCase()
    .replace(/[\s-]/g, "")
    .replace(/[IL]/g, "1")
    .replace(/O/g, "0");
  if (raw.length !== 12 || [...raw].some((c) => !ALPHABET.includes(c))) return null;
  return `${raw.slice(0, 4)}-${raw.slice(4, 8)}-${raw.slice(8, 12)}`;
}

export function hashAccessCode(code: string): string {
  return createHash("sha256").update(`little-game:${code}`).digest("hex");
}
