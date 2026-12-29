export function premiumUntilFromUnix(seconds: unknown): string | null {
  if (typeof seconds !== "number" || !Number.isFinite(seconds)) return null;
  return new Date(seconds * 1000).toISOString();
}

export function stripeGrantsPremium(status: unknown): boolean {
  return status === "active" || status === "trialing";
}

export function mercadoPagoGrantsPremium(status: unknown): boolean {
  return status === "authorized";
}

export function mercadoPagoEndsPlan(status: unknown): boolean {
  return status === "cancelled" || status === "canceled";
}

export function checkoutUrl(body: unknown): string | null {
  if (!body || typeof body !== "object") return null;
  const url = (body as { url?: unknown; init_point?: unknown }).url
    ?? (body as { init_point?: unknown }).init_point;
  if (typeof url !== "string" || !url.startsWith("https://")) return null;
  return url;
}

const LOCAL_HOST = /^(localhost|127\.0\.0\.1)(:\d+)?$/;

export function publicOrigin(hostHeader: string | null): string {
  const host = (hostHeader || "").split(",")[0]?.trim().toLowerCase() || "";
  if (host === "www.zallud.com" || host === "zallud.com") return `https://${host === "zallud.com" ? "www.zallud.com" : host}`;
  if (LOCAL_HOST.test(host)) return `http://${host}`;
  return "https://www.zallud.com";
}

/**
 * Mercado Pago webhook signature (x-signature: "ts=...,v1=...").
 * Manifest: id:<data.id>;request-id:<x-request-id>;ts:<ts>;  HMAC-SHA256 with the webhook secret.
 * https://www.mercadopago.com.ar/developers/en/docs/your-integrations/notifications/webhooks
 */
export function mercadoPagoManifest(dataId: string, requestId: string, ts: string): string {
  const parts: string[] = [];
  if (dataId) parts.push("id:" + dataId.toLowerCase() + ";");
  if (requestId) parts.push("request-id:" + requestId + ";");
  if (ts) parts.push("ts:" + ts + ";");
  return parts.join("");
}

export function parseMercadoPagoSignature(header: string | null): { ts: string; v1: string } | null {
  if (!header) return null;
  let ts = "";
  let v1 = "";
  for (const piece of header.split(",")) {
    const [rawKey, ...rest] = piece.split("=");
    const key = (rawKey || "").trim();
    const value = rest.join("=").trim();
    if (key === "ts") ts = value;
    if (key === "v1") v1 = value;
  }
  if (!ts || !/^[0-9a-f]{64}$/i.test(v1)) return null;
  return { ts, v1: v1.toLowerCase() };
}

export async function verifyMercadoPagoSignature(input: {
  secret: string;
  signature: string | null;
  requestId: string | null;
  dataId: string;
}): Promise<boolean> {
  if (!input.secret) return false;
  const parsed = parseMercadoPagoSignature(input.signature);
  if (!parsed) return false;
  const manifest = mercadoPagoManifest(input.dataId, input.requestId || "", parsed.ts);
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(input.secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const mac = new Uint8Array(await crypto.subtle.sign("HMAC", key, encoder.encode(manifest)));
  const hex = Array.from(mac, (byte) => byte.toString(16).padStart(2, "0")).join("");
  if (hex.length !== parsed.v1.length) return false;
  let diff = 0;
  for (let i = 0; i < hex.length; i += 1) diff |= hex.charCodeAt(i) ^ parsed.v1.charCodeAt(i);
  return diff === 0;
}

/** external_reference written at checkout: "<companion uuid>:<plan>". Older ones are just the uuid. */
export function parseExternalReference(value: unknown): { companionId: string; plan: string } {
  if (typeof value !== "string") return { companionId: "", plan: "" };
  const [id, plan] = value.split(":");
  return { companionId: id || "", plan: plan || "" };
}
