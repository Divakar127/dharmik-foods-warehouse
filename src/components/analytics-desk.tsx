"use client";
import Link from "next/link";
import { useState } from "react";
import { Heading, inr, useResource } from "./ops-shared";

type Report = {
  days: number; start: string; end: string;
  sales: { gross: string; net: string; refunded: string; discounts: string; orders: number; average_order_value: string };
  conversion: { orders_created: number; orders_confirmed: number; checkout_completion_rate: number | null; active_carts: number };
  customers: { ordering: number; repeat: number; new_accounts: number };
  daily: { date: string; orders: number; sales: string }[];
  top_products: { product_id: number; name: string; sku: string; units: number; sales: string }[];
  payment_methods: Record<string, number>; coupons: { code: string; orders: number; discount: string }[];
  fulfillment: { awaiting_dispatch: number; needs_review: number; in_transit: number; delivered: number; cancelled: number; returned_to_origin: number; average_hours_to_deliver: number | null };
  returns: { requested: number; rate: number | null; open: number };
  reviews: { pending: number; average: number | null; count: number };
  stock: { low_stock: unknown[]; out_of_stock: unknown[]; expiring: unknown[]; expired: unknown[] };
};
const short = (iso: string) => new Date(iso + "T00:00:00").toLocaleDateString("en-IN", { day: "numeric", month: "short" });
const pct = (v: number | null) => v == null ? "—" : `${v}%`;

function Tile({ label, value, note, href }: { label: string; value: string | number; note?: string; href?: string }) {
  const body = <><span>{label}</span><strong>{value}</strong>{note && <small>{note}</small>}</>;
  return href ? <Link href={href} className="ops-tile">{body}</Link> : <div className="ops-tile">{body}</div>;
}

/** Daily sales: one series, so one hue, no legend; hover shows the day's numbers. */
function DailySales({ daily }: { daily: Report["daily"] }) {
  const [hover, setHover] = useState<number | null>(null);
  const max = Math.max(1, ...daily.map(d => Number(d.sales)));
  const every = Math.ceil(daily.length / 8);
  const active = hover == null ? null : daily[hover];
  return <figure className="ops-chart" aria-labelledby="sales-chart-title">
    <figcaption id="sales-chart-title">Sales per day <small>Confirmed orders, India time</small></figcaption>
    <div className="ops-chart-plot" onMouseLeave={() => setHover(null)} aria-hidden="true">
      <div className="ops-chart-gridline" style={{ bottom: "100%" }}><span>{inr(max)}</span></div>
      <div className="ops-chart-gridline" style={{ bottom: "50%" }}><span>{inr(max / 2)}</span></div>
      <div className="ops-chart-bars" style={{ gridTemplateColumns: `repeat(${daily.length}, 1fr)` }}>
        {daily.map((d, i) => <div key={d.date} className={`ops-chart-slot${hover === i ? " is-active" : ""}`} onMouseEnter={() => setHover(i)}>
          <span className="ops-chart-bar" style={{ height: `${(Number(d.sales) / max) * 100}%` }}/></div>)}
      </div>
      {active && <div className="ops-chart-tip" style={{ left: `${((hover! + 0.5) / daily.length) * 100}%` }}><strong>{short(active.date)}</strong><span>{inr(active.sales)}</span><span>{active.orders} {active.orders === 1 ? "order" : "orders"}</span></div>}
    </div>
    <div className="ops-chart-axis" aria-hidden="true" style={{ gridTemplateColumns: `repeat(${daily.length}, 1fr)` }}>{daily.map((d, i) => <span key={d.date}>{i % every === 0 ? short(d.date) : ""}</span>)}</div>
    <table className="sr-only"><caption>Sales per day</caption><thead><tr><th>Date</th><th>Orders</th><th>Sales</th></tr></thead><tbody>{daily.map(d => <tr key={d.date}><td>{d.date}</td><td>{d.orders}</td><td>{inr(d.sales)}</td></tr>)}</tbody></table>
  </figure>;
}

export function AnalyticsDesk() {
  const [days, setDays] = useState(30);
  const { data, error, loading, reload } = useResource<Report>(`/api/warehouse/analytics?days=${days}`);
  const methods = data ? Object.entries(data.payment_methods) : [];
  const methodTotal = methods.reduce((n, [, v]) => n + v, 0);
  return <main className="ops-page">
    <Heading eyebrow="STORE" title="Sales analytics" text={data ? `${short(data.start)} – ${short(data.end)} · confirmed orders are paid online or placed as cash on delivery` : "Revenue, conversion, products and operations."}>
      <div className="ops-segment" role="group" aria-label="Period">{[7, 30, 90].map(n => <button key={n} aria-pressed={days === n} onClick={() => setDays(n)}>{n} days</button>)}</div>
      <button className="secondary" disabled={loading} onClick={reload}>Refresh</button></Heading>
    {error && <p className="alert" role="alert">{error} <button onClick={reload}>Try again</button></p>}
    {!data ? <p className="empty" role="status">Loading analytics…</p> : <div aria-busy={loading}>
      <div className="ops-tiles">
        <Tile label="Net sales" value={inr(data.sales.net)} note={`${inr(data.sales.gross)} gross · ${inr(data.sales.refunded)} refunded`}/>
        <Tile label="Orders" value={data.sales.orders} note={`${inr(data.sales.average_order_value)} average`}/>
        <Tile label="Checkout completion" value={pct(data.conversion.checkout_completion_rate)} note={`${data.conversion.orders_confirmed} of ${data.conversion.orders_created} orders placed were paid or COD`}/>
        <Tile label="Customers ordering" value={data.customers.ordering} note={`${data.customers.repeat} repeat · ${data.customers.new_accounts} new sign-ups`}/>
        <Tile label="Discounts given" value={inr(data.sales.discounts)} href="/promotions"/>
        <Tile label="Active carts" value={data.conversion.active_carts} note="Carts with items, not yet ordered"/>
      </div>
      <section className="catalog-panel ops-card"><DailySales daily={data.daily}/></section>
      <div className="ops-columns ops-even">
        <section className="catalog-panel ops-card"><h2>Top products</h2>{data.top_products.length ? <div className="table-wrap"><table><thead><tr><th>Product</th><th>Units</th><th>Sales</th></tr></thead><tbody>{data.top_products.map(p => <tr key={p.product_id}><td><strong>{p.name}</strong><small>{p.sku}</small></td><td>{p.units}</td><td>{inr(p.sales)}</td></tr>)}</tbody></table></div> : <p className="ops-muted">No confirmed orders in this period.</p>}</section>
        <section className="catalog-panel ops-card"><h2>Operations</h2><dl className="ops-facts ops-facts-grid">
          <div><dt>To pack &amp; ship</dt><dd><Link className="ops-link" href="/orders">{data.fulfillment.awaiting_dispatch}</Link></dd></div>
          <div><dt>Needs review</dt><dd className={data.fulfillment.needs_review ? "tone-danger" : ""}>{data.fulfillment.needs_review}</dd></div>
          <div><dt>In transit</dt><dd>{data.fulfillment.in_transit}</dd></div>
          <div><dt>Delivered</dt><dd>{data.fulfillment.delivered}</dd></div>
          <div><dt>Avg. confirmed → delivered</dt><dd>{data.fulfillment.average_hours_to_deliver == null ? "—" : `${data.fulfillment.average_hours_to_deliver} h`}</dd></div>
          <div><dt>Cancelled · RTO</dt><dd>{data.fulfillment.cancelled} · {data.fulfillment.returned_to_origin}</dd></div>
          <div><dt>Returns (rate)</dt><dd><Link className="ops-link" href="/returns">{data.returns.requested}</Link> ({pct(data.returns.rate)})</dd></div>
          <div><dt>Reviews to moderate</dt><dd><Link className="ops-link" href="/reviews">{data.reviews.pending}</Link>{data.reviews.average ? ` · avg ${data.reviews.average}★` : ""}</dd></div>
          <div><dt>Stock alerts</dt><dd><Link className="ops-link" href="/inventory">{data.stock.out_of_stock.length + data.stock.low_stock.length} low/out · {data.stock.expiring.length + data.stock.expired.length} expiring</Link></dd></div>
        </dl></section>
      </div>
      <div className="ops-columns ops-even">
        <section className="catalog-panel ops-card"><h2>Payment methods</h2>{methodTotal ? <ul className="ops-split">{methods.map(([k, v]) => <li key={k}><span>{k === "cod" ? "Cash on delivery" : k === "online" ? "Online (Razorpay)" : k}</span><strong>{v}</strong><small>{Math.round((v / methodTotal) * 100)}%</small></li>)}</ul> : <p className="ops-muted">No orders yet.</p>}</section>
        <section className="catalog-panel ops-card"><h2>Promo codes</h2>{data.coupons.length ? <div className="table-wrap"><table><thead><tr><th>Code</th><th>Orders</th><th>Discount</th></tr></thead><tbody>{data.coupons.map(c => <tr key={c.code}><td className="ops-code">{c.code}</td><td>{c.orders}</td><td>{inr(c.discount)}</td></tr>)}</tbody></table></div> : <p className="ops-muted">No promo codes used in this period.</p>}</section>
      </div>
      <p className="warehouse-note">Store visits aren't tracked, so conversion here starts at order placement. Gross sales exclude cancelled orders; net subtracts refunds processed for orders placed in this period.</p>
    </div>}
  </main>;
}
