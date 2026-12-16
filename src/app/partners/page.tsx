import { redirect } from "next/navigation";
import { authorized } from "../../lib/auth";
import { PartnerApi } from "../../components/partner-api";
import "./partners.css";
export const dynamic = "force-dynamic";
export const metadata = { title: "Partner API | Dharmik Foods warehouse" };

/** Public address of the partner MCP endpoint, shown to staff when onboarding partners (PUBLIC_API_URL). */
function mcpUrl() {
  try {
    const url = new URL(process.env.PUBLIC_API_URL || process.env.API_URL || "http://localhost:8000");
    return ["http:", "https:"].includes(url.protocol) && !url.username && !url.password ? `${url.origin}/mcp` : "http://localhost:8000/mcp";
  } catch { return "http://localhost:8000/mcp"; }
}

export default async function PartnersPage() {
  if (!(await authorized())) redirect("/?next=/partners");
  return <PartnerApi mcpUrl={mcpUrl()}/>;
}
