import { createHash, randomBytes, timingSafeEqual } from "node:crypto";

// 読み違えやすい I, L, O, U を含まない32文字（Crockford Base32）
const ALPHABET = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";
const LENGTH = 16; // 16文字 × 5ビット = 80ビット（006 FR-011）

export function generateRecoveryCode(): string {
  // 256は32で割り切れるので、剰余に偏りは出ない
  const chars = Array.from(randomBytes(LENGTH), (byte) => ALPHABET[byte % ALPHABET.length]);
  return chars.join("").match(/.{4}/g)!.join("-");
}

function normalize(code: string): string {
  return code.toUpperCase().replace(/[\s-]/g, "").replace(/O/g, "0").replace(/[IL]/g, "1");
}

// 長いランダムな値なので、SHA-256で足りる。コードそのものは保存しない（FR-012）
export function hashRecoveryCode(code: string): string {
  return createHash("sha256").update(normalize(code)).digest("hex");
}

export function matchesRecoveryCode(code: string, hash: string | null): boolean {
  if (!hash) return false;
  return timingSafeEqual(Buffer.from(hashRecoveryCode(code)), Buffer.from(hash));
}
