import { redirect } from "next/navigation";
import { authorized } from "../../lib/auth";
import { InventoryDesk } from "../../components/inventory-desk";
export const dynamic = "force-dynamic";
export const metadata = { title: "Inventory | Dharmik Foods warehouse" };
export default async function Page() {
  if (!(await authorized())) redirect("/?next=/inventory");
  return <InventoryDesk/>;
}
