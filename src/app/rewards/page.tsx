import { redirect } from "next/navigation";
import { authorized } from "../../lib/auth";
import { GrowthDesk } from "../../components/growth-desk";
export const dynamic = "force-dynamic";
export const metadata = { title: "Rewards & reminders | Dharmik Foods warehouse" };
export default async function Page() {
  if (!(await authorized())) redirect("/?next=/rewards");
  return <GrowthDesk/>;
}
