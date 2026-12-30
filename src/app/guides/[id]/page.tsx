import { notFound, redirect } from "next/navigation";
import { GuideEditor } from "../../../components/guide-editor";
import { authorized } from "../../../lib/auth";
import "../guides.css";
export const dynamic = "force-dynamic";
export const metadata = { title: "Product guide | Dharmik Foods warehouse" };
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[1-9]\d{0,8}$/.test(id)) notFound();
  if (!(await authorized())) redirect(`/?next=/guides/${id}`);
  return <GuideEditor id={Number(id)}/>;
}
