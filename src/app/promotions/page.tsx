import { redirect } from "next/navigation";
import { authorized } from "../../lib/auth";
import { PromotionsDesk } from "../../components/promotions-desk";
export const dynamic = "force-dynamic";
export const metadata = { title: "Promotions | Dharmik Foods warehouse" };
export default async function Page() {
  if (!(await authorized())) redirect("/?next=/promotions");
  return <PromotionsDesk/>;
}
