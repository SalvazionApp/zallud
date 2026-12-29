/**
 * Baseline for every Zallud response.
 * The microphone stays on for this origin because the companion listens here.
 * Location stays on for this origin so the first language can follow the person.
 * Coordinates are used once and are not stored. Camera stays off.
 * The browser talks to Grok Voice directly with an ephemeral token;
 * Supabase is reached only from the server.
 * Google Identity Services (accounts.google.com/gsi) draws the Google sign-in button.
 */
export const SECURITY_HEADERS: { key: string; value: string }[] = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Cross-Origin-Resource-Policy", value: "same-site" },
  { key: "X-DNS-Prefetch-Control", value: "on" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(self), geolocation=(self), payment=()",
  },
  {
    key: "Content-Security-Policy",
    value: [
      "default-src 'self'",
      "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://va.vercel-scripts.com https://accounts.google.com/gsi/client",
      "style-src 'self' 'unsafe-inline' https://accounts.google.com/gsi/style",
      "img-src 'self' data: blob:",
      "media-src 'self' blob:",
      "font-src 'self' data:",
      "connect-src 'self' https://api.grok.com wss://api.grok.com https://vitals.vercel-insights.com https://accounts.google.com/gsi/",
      "frame-src 'self' https://accounts.google.com/gsi/",
      "frame-ancestors 'none'",
      "base-uri 'self'",
      "form-action 'self'",
      "object-src 'none'",
      "worker-src 'self' blob:",
    ].join("; "),
  },
];
