import type { SignedRecord } from "./types";

// Public testnet signing key from /v1/signing-key. Never trust a key supplied by the file.
const publicKey = "71f53c7fdd7e31ebc1e1712fb98ed9d70b963f133ef7d68dda9ed86971b7b0ee";
const bytes = (hex: string) => Uint8Array.from(hex.match(/../g) ?? [], s => parseInt(s, 16));
const hex = (buf: ArrayBuffer) => Array.from(new Uint8Array(buf), b => b.toString(16).padStart(2, "0")).join("");

function canonical(value: unknown): string {
  if (Array.isArray(value)) return "[" + value.map(canonical).join(",") + "]";
  if (value && typeof value === "object") {
    const obj = value as Record<string, unknown>;
    return "{" + Object.keys(obj).sort().map(k => JSON.stringify(k) + ":" + canonical(obj[k])).join(",") + "}";
  }
  return JSON.stringify(value);
}

export async function verifyProof(record: SignedRecord) {
  if (!record?.body || !/^[0-9a-f]{128}$/.test(record.signature) ||
      Object.keys(record).sort().join() !== "body,key_id,sha256,signature") return false;
  const keyBytes = bytes(publicKey);
  if (hex(await crypto.subtle.digest("SHA-256", keyBytes)) !== record.key_id) return false;
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(canonical(record.body)));
  if (hex(digest) !== record.sha256) return false;
  const key = await crypto.subtle.importKey("raw", keyBytes, "Ed25519", false, ["verify"]);
  return crypto.subtle.verify("Ed25519", key, bytes(record.signature), digest);
}

export function saveProof(record: SignedRecord) {
  const a = document.createElement("a");
  a.download = "mockme-proof-" + record.sha256.slice(0, 12) + ".json";
  a.href = URL.createObjectURL(new Blob([JSON.stringify(record, null, 2)], { type: "application/json" }));
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
