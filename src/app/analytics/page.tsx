import { redirect } from "next/navigation";
import { authorized } from "../../lib/auth";
import { AnalyticsDesk } from "../../components/analytics-desk";
export const dynamic = "force-dynamic";
export const metadata = { title: "Analytics | Dharmik Foods warehouse" };
export default async function Page() {
  if (!(await authorized())) redirect("/?next=/analytics");
  return <AnalyticsDesk/>;
}
