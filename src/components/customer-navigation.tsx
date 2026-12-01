import Link from "next/link";
import { WarehouseBrand } from "./brand";
export function CustomerNavigation() {
  return <header className="customer-navigation"><WarehouseBrand/><nav aria-label="Warehouse navigation"><Link href="/">Catalog</Link><Link href="/pantry">Pantry</Link><Link href="/orders">Orders</Link><Link href="/enquiries">Enquiries</Link><Link href="/customers" aria-current="page">Customers</Link></nav></header>;
}
