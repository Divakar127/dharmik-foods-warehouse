// Resolve at runtime so the same container image works locally and in Azure.
export const dynamic = "force-dynamic";
export function GET() {
  try {
    const url = new URL(process.env.STOREFRONT_URL || "http://localhost:3000");
    if (!["http:", "https:"].includes(url.protocol) || url.username || url.password) throw new Error("Invalid store URL");
    return Response.redirect(url.origin, 307);
  } catch {
    return Response.json({ error: "Store URL is not configured correctly." }, { status: 503 });
  }
}
