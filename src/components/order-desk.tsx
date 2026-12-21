"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { FULFILLMENT, Heading, PAYMENT, Pill, inr, useResource, when } from "./ops-shared";

type Row = { id: string; number: string; created_at: string; customer_name: string; item_count: number; total: string; payment_status: string; payment_method: string; fulfillment_status: string; tracking_number: string; pending_refund: boolean; delivery_slot?: string };
type Page = { items: Row[]; total: number; page: number; page_size: number; counts: Record<string, number> };
const VIEWS: [string, string][] = [["to_ship", "To pack & ship"], ["review", "Needs review"], ["in_transit", "In transit"], ["delivered", "Delivered"], ["unpaid", "Unpaid"], ["cancelled", "Cancelled & RTO"], ["refunds", "Refunds pending"], ["all", "All orders"]];

export function OrderDesk() {
  const [view, setView] = useState("to_ship"), [query, setQuery] = useState(""), [search, setSearch] = useState(""), [page, setPage] = useState(1);
  useEffect(() => { const t = setTimeout(() => { setSearch(query.trim()); setPage(1); }, 300); return () => clearTimeout(t); }, [query]);
  const { data, error, loading, reload } = useResource<Page>(`/api/warehouse/orders?view=${view}&q=${encodeURIComponent(search)}&page=${page}`);
  const pages = data ? Math.max(1, Math.ceil(data.total / data.page_size)) : 1;
  return <main className="ops-page">
    <Heading eyebrow="SALES" title="Orders" text="Pack, ship and track orders; handle cancellations and refunds."><button className="secondary" disabled={loading} onClick={reload}>Refresh</button></Heading>
    <div className="ops-tabs" role="group" aria-label="Order views">{VIEWS.map(([key, label]) => <button key={key} aria-pressed={view === key} onClick={() => { setView(key); setPage(1); }}><span>{label}</span>{key !== "all" && <strong>{data?.counts[key] ?? "–"}</strong>}</button>)}</div>
    <div className="ops-toolbar"><input type="search" placeholder="Search order number, customer, phone or AWB…" value={query} maxLength={80} onChange={e => setQuery(e.target.value)} aria-label="Search orders"/><span>{data ? `${data.total} ${data.total === 1 ? "order" : "orders"}` : ""}</span></div>
    {error && <p className="alert" role="alert">{error} <button onClick={reload}>Try again</button></p>}
    <section className="catalog-panel"><div className="table-wrap" aria-busy={loading}><table><thead><tr><th>Order</th><th>Customer</th><th>Items</th><th>Total</th><th>Payment</th><th>Status</th><th>Tracking</th></tr></thead>
      <tbody>{data?.items.map(o => <tr key={o.id} className="ops-row"><td><Link href={`/orders/${o.id}`} className="ops-link"><strong>{o.number}</strong></Link><small>{when(o.created_at)}</small></td><td>{o.customer_name}{o.delivery_slot && <small>{o.delivery_slot}</small>}</td><td>{o.item_count}</td><td>{inr(o.total)}</td>
        <td><Pill map={PAYMENT} value={o.payment_status}/>{o.pending_refund && <small className="ops-flag">Refund pending</small>}</td><td><Pill map={FULFILLMENT} value={o.fulfillment_status}/></td><td>{o.tracking_number || "—"}</td></tr>)}</tbody></table>
      {loading ? <p className="empty" role="status">Loading orders…</p> : data && data.items.length === 0 && <p className="empty">No orders in this view.</p>}</div></section>
    {pages > 1 && <div className="ops-pager"><button className="secondary" disabled={page <= 1} onClick={() => setPage(page - 1)}>← Newer</button><span>Page {page} of {pages}</span><button className="secondary" disabled={page >= pages} onClick={() => setPage(page + 1)}>Older →</button></div>}
  </main>;
}
