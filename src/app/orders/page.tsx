import { redirect } from "next/navigation";
import { authorized } from "../../lib/auth";
import { OrderDesk } from "../../components/order-desk";
export const dynamic = "force-dynamic";
export const metadata = { title: "Orders | Dharmik Foods warehouse" };
export default async function Page() {
  if (!(await authorized())) redirect("/?next=/orders");
  return <OrderDesk/>;
}
