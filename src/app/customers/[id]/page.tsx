import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { authorized } from "../../../lib/auth";
import { CustomerNavigation } from "../../../components/customer-navigation";
import { CustomerProfile } from "../../../components/customer-profile";
import "../customers.css";
export const dynamic="force-dynamic";
export const metadata={title:"Customer insights | Dharmik Foods warehouse"};
export default async function Customer({params}:{params:Promise<{id:string}>}) {
  if(!(await authorized()))redirect("/?next=/customers");
  const {id}=await params;if(!/^[a-f0-9]{32}$/.test(id))notFound();
  return <main className="customer-workspace"><CustomerNavigation/><Link className="customer-back" href="/customers">← All customers</Link><CustomerProfile id={id}/></main>;
}
