export type ApiKey = { id: string; label: string; prefix: string; created_at: string; last_used_at: string | null; revoked_at: string | null };
export type ApiClient = {
  id: string; kind: "partner" | "vendor"; name: string; contact_email: string; notes: string; scopes: string[];
  rate_limit_per_minute: number; status: "active" | "suspended"; version: number; created_at: string; updated_at: string; keys: ApiKey[];
  sign_in_emails: string[];
};
export type ApiClientList = { items: ApiClient[]; scopes: Record<string, string> };
export type IssuedKey = ApiKey & { key: string };
export type ApiActivity = { id: string; at: string; client_id: string; client_name: string; tool: string; write: boolean; ok: boolean; target: string; error: string };
export type ApiConnection = { id: string; app_name: string; via: string; scopes: string[]; granted_at: string | null; last_refreshed_at: string | null };
export type ApiActivityPage = { items: ApiActivity[]; total: number; page: number; page_size: number };

// Scopes that expose private data or can remove things get an extra warning in the editor.
export const sensitiveScopes = new Set(["customers:read", "products:delete", "orders:read", "orders:write", "refunds:write", "support:manage", "settings:manage", "vendors:manage"]);

/** Emails typed one per line or comma-separated, as the API expects them. */
export const parseEmails = (text: string) => text.split(/[\s,;]+/).map(v => v.trim().toLowerCase()).filter(Boolean);
