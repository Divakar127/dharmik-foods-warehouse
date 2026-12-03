import { notFound, redirect } from "next/navigation";
import { authorized } from "../../../lib/auth";
import { VendorProfile } from "../../../components/vendor-profile";
import "../vendors.css";
export const dynamic = "force-dynamic";
export const metadata = { title: "Vendor | Dharmik warehouse" };
export default async function VendorPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!(await authorized())) redirect(`/?next=/vendors/${id}`);
  if (!/^[a-f0-9]{32}$/.test(id)) notFound();
  return <VendorProfile id={id}/>;
}
