import { redirect } from "next/navigation";
import { authorized } from "../../lib/auth";
import { EnquiryInbox } from "../../components/enquiry-inbox";
import "./enquiries.css";
export const dynamic = "force-dynamic";
export const metadata = { title: "Customer enquiries | Dharmik Foods warehouse" };
export default async function EnquiriesPage() {
  if (!(await authorized())) redirect("/?next=/enquiries");
  return <EnquiryInbox/>;
}
