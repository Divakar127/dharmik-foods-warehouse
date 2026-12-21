import { redirect } from "next/navigation";
import { authorized } from "../../lib/auth";
import { ReviewDesk } from "../../components/review-desk";
export const dynamic = "force-dynamic";
export const metadata = { title: "Reviews | Dharmik Foods warehouse" };
export default async function Page() {
  if (!(await authorized())) redirect("/?next=/reviews");
  return <ReviewDesk/>;
}
