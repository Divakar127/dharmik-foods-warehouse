import { redirect } from "next/navigation";
import { authorized } from "../../lib/auth";
import { CombosDesk } from "../../components/combos-desk";
export const dynamic = "force-dynamic";
export const metadata = { title: "Combos & gift boxes | Dharmik Foods warehouse" };
export default async function Page() {
  if (!(await authorized())) redirect("/?next=/combos");
  return <CombosDesk/>;
}
