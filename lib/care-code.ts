const ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
const CODE = /^[ABCDEFGHJKMNPQRSTUVWXYZ23456789]{6}$/;

export function makeCareCode(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(6));
  return Array.from(bytes, (byte) => ALPHABET[byte % ALPHABET.length]).join("");
}

export function cleanCareCode(raw: unknown): string {
  if (typeof raw !== "string") return "";
  const code = raw.trim().toUpperCase().replace(/[^A-Z0-9]/g, "");
  return CODE.test(code) ? code : "";
}

export function cleanCareNote(raw: unknown): string {
  if (typeof raw !== "string") return "";
  const body = raw.trim().replace(/\s+/g, " ");
  if (body.length < 1 || body.length > 500) return "";
  if (/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(body)) return "";
  return body;
}

export function safeCareNext(raw: unknown): "/cuidado" | "/" {
  return raw === "/cuidado" ? "/cuidado" : "/";
}
