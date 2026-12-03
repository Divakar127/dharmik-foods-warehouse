import { redirect } from "next/navigation";
import { authorized } from "../../../lib/auth";
import { VendorNew } from "../../../components/vendor-new";
import "../vendors.css";
export const dynamic = "force-dynamic";
export const metadata = { title: "Add vendor | Dharmik warehouse" };
export default async function NewVendorPage() { if (!(await authorized())) redirect("/?next=/vendors/new"); return <VendorNew/>; }
