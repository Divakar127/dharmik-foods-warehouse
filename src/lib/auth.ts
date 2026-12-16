import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
export const cookieName = "dm_warehouse_session";
export const secret = () => process.env.WAREHOUSE_API_KEY || "";
const sign = (value: string) => createHmac("sha256", secret()).update(`dm-session:${value}`).digest("hex");
export function equal(a: string, b: string) { const x = Buffer.from(a); const y = Buffer.from(b); return x.length === y.length && timingSafeEqual(x, y); }
export function token() { const expires = String(Date.now() + 8 * 60 * 60 * 1000); return `${expires}.${sign(expires)}`; }
export async function authorized() {
  // Read the cookie first: it marks every page as per-request. Checking the key first let builds
  // without WAREHOUSE_API_KEY (Docker) prerender the signed-out layout and serve it to everyone.
  const value = (await cookies()).get(cookieName)?.value || "";
  if (!secret()) return false;
  const [expires, signature, extra] = value.split(".");
  return !extra && /^\d+$/.test(expires || "") && Number(expires) > Date.now() && equal(signature || "", sign(expires));
}
export function sameOrigin(request: Request) {
  // Standalone Next.js uses its internal listener in request.url. Azure ingress
  // preserves the public Host and supplies the original HTTPS protocol.
  const url = new URL(request.url);
  const host = request.headers.get("host") || url.host;
  const protocol = request.headers.get("x-forwarded-proto")?.split(",")[0].trim() || url.protocol.slice(0, -1);
  return ["http", "https"].includes(protocol) && request.headers.get("origin") === `${protocol}://${host}`;
}
