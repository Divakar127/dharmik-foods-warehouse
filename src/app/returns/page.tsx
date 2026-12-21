import { redirect } from "next/navigation";
import { authorized } from "../../lib/auth";
import { ReturnsDesk } from "../../components/returns-desk";
export const dynamic = "force-dynamic";
export const metadata = { title: "Returns | Dharmik Foods warehouse" };
export default async function Page() {
  if (!(await authorized())) redirect("/?next=/returns");
  return <ReturnsDesk/>;
}
