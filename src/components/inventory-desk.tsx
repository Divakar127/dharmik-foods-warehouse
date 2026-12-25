"use client";
import { useState, type FormEvent } from "react";
import { request } from "../lib/api";
import { RestockPanel } from "./restock-panel";
import { Feedback, Heading, day, useAction, useResource, when } from "./ops-shared";

type StockRow = { product_id: number; name: string; sku: string; stock: number; threshold: number; location: string };
type LotRow = { lot_id: string | null; product_id: number; name: string; sku: string; lot_code: string; quantity: number; best_before: string };
type Alerts = { low_stock: StockRow[]; out_of_stock: StockRow[]; expiring: LotRow[]; expired: LotRow[]; expiring_days: number; count: number };
type Lot = { id: string; lot_code: string; quantity: number; received_quantity: number; best_before: string | null; location: string; supplier: string; received_at: string; expired: boolean; written_off: number; movements: { at: string; change: number; reason: string }[] };
type Lots = { product_id: number; tracked: boolean; items: Lot[] };
type Trace = { lot: Lot; orders: { id: string; number: string; customer: string; phone: string; units: number; fulfillment_status: string }[] };

export function InventoryDesk() {
  const { data, error, loading, reload } = useResource<Alerts>("/api/warehouse/stock-alerts?days=30");
  const [product, setProduct] = useState<number | null>(null), [lookup, setLookup] = useState("");
  const writeOff = useAction();
  const open = (id: number) => { setProduct(id); setTimeout(() => document.getElementById("lot-panel")?.scrollIntoView({ behavior: "smooth" }), 0); };
  return <main className="ops-page">
    <Heading eyebrow="CATALOG" title="Inventory & lots" text="Low stock, expiring batches and lot tracking. Orders draw from the batch that expires first."><button className="secondary" disabled={loading} onClick={reload}>Refresh</button></Heading>
    {error && <p className="alert" role="alert">{error} <button onClick={reload}>Try again</button></p>}
    <div className="ops-stats">
      <div><span>Out of stock</span><strong className={data?.out_of_stock.length ? "tone-danger" : ""}>{data?.out_of_stock.length ?? "–"}</strong></div>
      <div><span>Low stock</span><strong className={data?.low_stock.length ? "tone-warn" : ""}>{data?.low_stock.length ?? "–"}</strong></div>
      <div><span>Expiring in 30 days</span><strong className={data?.expiring.length ? "tone-warn" : ""}>{data?.expiring.length ?? "–"}</strong></div>
      <div><span>Expired, still on hand</span><strong className={data?.expired.length ? "tone-danger" : ""}>{data?.expired.length ?? "–"}</strong></div>
    </div>
    <div className="ops-columns ops-even">
      <section className="catalog-panel ops-card"><h2>Restock soon</h2>
        {data && !data.out_of_stock.length && !data.low_stock.length ? <p className="ops-muted">Every published product is above its low-stock level.</p> :
        <div className="table-wrap"><table><thead><tr><th>Product</th><th>Stock</th><th>Alert at</th><th/></tr></thead><tbody>
          {[...(data?.out_of_stock || []), ...(data?.low_stock || [])].map(p => <tr key={p.product_id}><td><strong>{p.name}</strong><small>{p.sku} · {p.location}</small></td><td className={p.stock ? "tone-warn" : "tone-danger"}>{p.stock || "Sold out"}</td><td>≤ {p.threshold}</td><td><button className="secondary" onClick={() => open(p.product_id)}>Receive stock</button></td></tr>)}</tbody></table></div>}
        <p className="ops-muted">Set each product's alert level in its editor (Low-stock threshold).</p></section>
      <section className="catalog-panel ops-card"><div className="ops-card-head"><h2>Best-before watch</h2>{!!data?.expired.length && <button className="secondary ops-danger" disabled={writeOff.busy} onClick={() => void writeOff.run(() => request<{ units: number; products: number }>("/api/warehouse/lots/write-off-expired", { method: "POST" }).then(r => { reload(); return r; }), "Expired lots written off.")}>Write off expired lots</button>}</div>
        <Feedback error={writeOff.error} notice={writeOff.notice}/>
        {data && !data.expired.length && !data.expiring.length ? <p className="ops-muted">Nothing expires in the next {data.expiring_days} days.</p> :
        <div className="table-wrap"><table><thead><tr><th>Product</th><th>Lot</th><th>Units</th><th>Best before</th><th/></tr></thead><tbody>
          {[...(data?.expired || []), ...(data?.expiring || [])].map((l, i) => <tr key={(l.lot_id || "p") + i}><td><strong>{l.name}</strong><small>{l.sku}</small></td><td>{l.lot_code || "—"}</td><td>{l.quantity}</td><td className={l.best_before < new Date().toISOString().slice(0, 10) ? "tone-danger" : "tone-warn"}>{day(l.best_before)}</td><td><button className="secondary" onClick={() => open(l.product_id)}>Lots</button></td></tr>)}</tbody></table></div>}
        <p className="ops-muted">Expired lots stop selling automatically within the hour; writing off records the loss.</p></section>
    </div>
    <RestockPanel/>
    <form className="ops-toolbar" onSubmit={e => { e.preventDefault(); const id = Number(lookup); if (id > 0) open(id); }}><label>Product ID<input inputMode="numeric" pattern="\d+" value={lookup} onChange={e => setLookup(e.target.value)} placeholder="e.g. 12"/></label><button className="secondary">Open lots</button><span className="ops-muted">The product ID is in the product editor's address bar.</span></form>
    {product && <LotPanel key={product} productId={product} onChange={reload}/>}
  </main>;
}

function LotPanel({ productId, onChange }: { productId: number; onChange: () => void }) {
  const { data, setData, error } = useResource<Lots>(`/api/warehouse/products/${productId}/lots`);
  const action = useAction();
  const [form, setForm] = useState({ lot_code: "", quantity: "", best_before: "", supplier: "", location: "", note: "" });
  const [adjusting, setAdjusting] = useState<Lot | null>(null), [adjust, setAdjust] = useState({ quantity: "", reason: "" });
  const [trace, setTrace] = useState<Trace | null>(null);
  async function receive(event: FormEvent) {
    event.preventDefault();
    const result = await action.run(() => request<Lots>(`/api/warehouse/products/${productId}/lots`, { method: "POST", body: JSON.stringify({ ...form, quantity: Number(form.quantity), best_before: form.best_before || null }) }), "Lot received. Stock updated.");
    if (result) { setData(result); setForm({ lot_code: "", quantity: "", best_before: "", supplier: "", location: "", note: "" }); onChange(); }
  }
  async function saveAdjust(event: FormEvent) {
    event.preventDefault(); if (!adjusting) return;
    const result = await action.run(() => request<Lots>(`/api/warehouse/lots/${adjusting.id}`, { method: "PATCH", body: JSON.stringify({ quantity: Number(adjust.quantity), reason: adjust.reason }) }), "Lot adjusted.");
    if (result) { setData(result); setAdjusting(null); onChange(); }
  }
  return <section id="lot-panel" className="catalog-panel ops-card"><h2>Lots for product #{productId}</h2>
    {error && <p className="alert" role="alert">{error}</p>}
    {data && !data.tracked && <p className="ops-muted">This product isn't on lot tracking yet. Receiving the first lot moves its current stock into an "OPENING" lot; after that, stock and best-before are managed here instead of in the product editor.</p>}
    {data?.tracked && <div className="table-wrap"><table><thead><tr><th>Lot</th><th>On hand</th><th>Received</th><th>Best before</th><th>Supplier · location</th><th/></tr></thead><tbody>
      {data.items.map(l => <tr key={l.id} className={l.expired ? "is-expired" : undefined}><td><strong>{l.lot_code}</strong><small>{when(l.received_at)}</small></td><td>{l.quantity}{l.written_off ? <small>{l.written_off} written off</small> : null}</td><td>{l.received_quantity}</td>
        <td className={l.expired ? "tone-danger" : undefined}>{l.best_before ? day(l.best_before) : "—"}{l.expired ? " · expired" : ""}</td><td>{[l.supplier, l.location].filter(Boolean).join(" · ") || "—"}</td>
        <td className="ops-row-actions"><button className="secondary" onClick={() => { setAdjusting(l); setAdjust({ quantity: String(l.quantity), reason: "" }); }}>Adjust</button><button className="secondary" onClick={() => void request<Trace>(`/api/warehouse/lots/${l.id}/trace`).then(setTrace)}>Trace</button></td></tr>)}</tbody></table></div>}
    {adjusting && <form className="ops-confirm ops-form" onSubmit={saveAdjust}><h3>Adjust {adjusting.lot_code}</h3><div className="ops-grid"><label>Units on hand<input type="number" min="0" required value={adjust.quantity} onChange={e => setAdjust({ ...adjust, quantity: e.target.value })}/></label><label>Reason<input required minLength={3} maxLength={300} value={adjust.reason} onChange={e => setAdjust({ ...adjust, reason: e.target.value })} placeholder="Stock count, damaged, sample…"/></label></div>
      <div className="ops-buttons"><button className="primary" disabled={action.busy}>Save</button><button type="button" className="secondary" onClick={() => setAdjusting(null)}>Cancel</button></div></form>}
    {trace && <div className="ops-confirm"><h3>Customers who received {trace.lot.lot_code}</h3>{trace.orders.length ? <ul className="ops-items">{trace.orders.map(o => <li key={o.id}>{o.number} · {o.customer} · {o.phone} · {o.units} units <small>{o.fulfillment_status.replaceAll("_", " ")}</small></li>)}</ul> : <p className="ops-muted">No orders have drawn from this lot.</p>}<button className="secondary" onClick={() => setTrace(null)}>Close</button></div>}
    <form className="ops-form" onSubmit={receive}><h3>Receive a lot</h3><div className="ops-grid">
      <label>Lot / batch code<input required maxLength={40} pattern="[A-Za-z0-9][A-Za-z0-9._/\-]*" value={form.lot_code} onChange={e => setForm({ ...form, lot_code: e.target.value })} placeholder="As printed on the pack"/></label>
      <label>Units<input required type="number" min="1" value={form.quantity} onChange={e => setForm({ ...form, quantity: e.target.value })}/></label>
      <label>Best before<input type="date" value={form.best_before} onChange={e => setForm({ ...form, best_before: e.target.value })}/></label>
      <label>Supplier<input maxLength={120} value={form.supplier} onChange={e => setForm({ ...form, supplier: e.target.value })}/></label>
      <label>Location<input maxLength={60} value={form.location} onChange={e => setForm({ ...form, location: e.target.value })} placeholder="Shelf, e.g. A-01"/></label>
      <label>Note<input maxLength={300} value={form.note} onChange={e => setForm({ ...form, note: e.target.value })}/></label></div>
      <Feedback error={action.error} notice={action.notice}/>
      <button className="primary" disabled={action.busy}>{action.busy ? "Saving…" : "Receive lot"}</button></form>
  </section>;
}
