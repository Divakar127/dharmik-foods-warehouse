import { redirect } from "next/navigation";
import { authorized } from "../../lib/auth";
import { ScanCodesDesk } from "../../components/scan-codes-desk";
import "./scan-codes.css";
export const dynamic = "force-dynamic";
export const metadata = { title: "Scan codes | Dharmik Foods warehouse" };
export default async function Page() {
  if (!(await authorized())) redirect("/?next=/scan-codes");
  return <ScanCodesDesk/>;
}
