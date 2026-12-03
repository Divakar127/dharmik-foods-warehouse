import { redirect } from "next/navigation";
import { authorized } from "../../lib/auth";
import { VendorHub } from "../../components/vendor-hub";
import "./vendors.css";
export const dynamic = "force-dynamic";
export const metadata = { title: "Vendors | Dharmik warehouse" };
export default async function VendorsPage() { if (!(await authorized())) redirect("/?next=/vendors"); return <VendorHub/>; }
