// Process liveness only: database readiness is checked by the backend /health probe.
export const dynamic = "force-dynamic";
export function GET() {
  return Response.json({ status: "ok", release: process.env.APP_RELEASE || "local" }, { headers: { "Cache-Control": "no-store" } });
}
