import { notFound, redirect } from "next/navigation";
import { authorized } from "../../../lib/auth";
import { OrderDetail } from "../../../components/order-detail";
export const dynamic = "force-dynamic";
export const metadata = { title: "Order | Dharmik Foods warehouse" };
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!(await authorized())) redirect(`/?next=/orders/${id}`);
  if (!/^[a-f0-9]{32}$/.test(id)) notFound();
  return <OrderDetail id={id}/>;
}
