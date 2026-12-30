import { redirect } from "next/navigation";
import { GuidesDesk } from "../../components/guides-desk";
import { authorized } from "../../lib/auth";
import "./guides.css";
export const dynamic = "force-dynamic";
export const metadata = { title: "Product guides | Dharmik Foods warehouse" };
export default async function Page() {
  if (!(await authorized())) redirect("/?next=/guides");
  return <GuidesDesk/>;
}
