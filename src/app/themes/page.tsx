import { redirect } from "next/navigation";
import { authorized } from "../../lib/auth";
import { ThemesDesk } from "../../components/themes-desk";
import "../../shared/seasons.css";
import "./themes.css";
export const dynamic = "force-dynamic";
export const metadata = { title: "Store themes | Dharmik Foods warehouse" };
export default async function Page() {
  if (!(await authorized())) redirect("/?next=/themes");
  return <ThemesDesk/>;
}
