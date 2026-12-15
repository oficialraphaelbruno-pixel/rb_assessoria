import "server-only";

export const env = {
  /** Banco (Neon Data API) configurado no servidor: URL + chave de assinatura. */
  dbConfigured: !!process.env.DATA_API_URL && !!process.env.DATA_API_JWT_PRIVATE_KEY,
  neonAuthUrl: process.env.NEON_AUTH_URL || "",
  sessionSecretOk: (process.env.SESSION_SECRET || "").length >= 32,
  siteUrl: process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000",
  ipSalt: process.env.IP_HASH_SALT || "rb-dev-salt",
  anthropicKey: process.env.ANTHROPIC_API_KEY || "",
  openaiKey: process.env.OPENAI_API_KEY || "",
  resendKey: process.env.RESEND_API_KEY || "",
  resendSegmentId: process.env.RESEND_SEGMENT_ID || "",
  metaToken: process.env.META_ADS_ACCESS_TOKEN || "",
  metaAdAccountId: (process.env.META_AD_ACCOUNT_ID || "").replace(/^act_/, ""),
  metaGraphVersion: process.env.META_GRAPH_VERSION || "v23.0",
  notifyTo: process.env.NOTIFY_EMAIL_TO || "",
  notifyFrom: process.env.NOTIFY_EMAIL_FROM || "",
  leadsWebhookToken: process.env.LEADS_WEBHOOK_TOKEN || "",
  cronSecret: process.env.CRON_SECRET || "",
};
