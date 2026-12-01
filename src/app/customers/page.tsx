import { redirect } from "next/navigation";
import { authorized } from "../../lib/auth";
import { CustomerDirectory } from "../../components/customer-directory";
import { CustomerNavigation } from "../../components/customer-navigation";
import "./customers.css";
export const dynamic="force-dynamic";
export const metadata={title:"Customers | Dharmik Foods warehouse"};
export default async function Customers() {
  if(!(await authorized()))redirect("/?next=/customers");
  return <main className="customer-workspace"><CustomerNavigation/><div className="customer-page-heading"><p className="eyebrow">CUSTOMER INSIGHTS</p><h1>Your customers</h1><p>Verified accounts, sign-ins and the orders behind every customer.</p></div><CustomerDirectory/></main>;
}
