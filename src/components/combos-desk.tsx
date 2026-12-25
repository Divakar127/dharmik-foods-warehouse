"use client";
import { useEffect, useState, type FormEvent } from "react";
import { request } from "../lib/api";
import type { Product, ProductPage } from "../shared/catalog";
import { Feedback, Heading, inr, useAction, useResource } from "./ops-shared";

type Item = { product_id: number; quantity: number; name: string; pack_size: string; price: string; published: boolean; available: boolean };
type Combo = { id: string; name: string; description: string; kind: "combo" | "gift"; occasion: string; saving_percent: number; items: Item[]; regular_price: string; saving: string; price: string; available: boolean; active: boolean; visible: boolean; version: number };
type Draft = Pick<Combo, "name" | "description" | "kind" | "occasion" | "saving_percent" | "items" | "active"> & { id?: string; version?: number };
const blank: Draft = { name: "", description: "", kind: "combo", occasion: "", saving_percent: 5, items: [], active: false };

function state(c: Combo) {
  if (!c.active) return ["Not on sale", "muted"];
  if (!c.visible) return ["Hidden: a product isn't published", "danger"];
  return c.available ? ["On sale", "ok"] : ["Sold out", "warn"];
}

export function CombosDesk() {
  const { data, error, loading, reload } = useResource<Combo[]>("/api/warehouse/combos");
  const [editing, setEditing] = useState<Draft | null>(null);
  const action = useAction();
  async function remove(combo: Combo) {
    if (!window.confirm(`Delete "${combo.name}"? This can't be undone. Orders already placed keep their saving.`)) return;
    await action.run(async () => { await request(`/api/warehouse/combos/${combo.id}`, { method: "DELETE" }); reload(); }, "Deleted.");
  }
  return <main className="ops-page">
    <Heading eyebrow="SALES" title="Combos & gift boxes" text="Products that cost less when bought together. The saving comes off by itself when a cart holds the full set."><button className="primary" onClick={() => setEditing({ ...blank })}>New combo</button></Heading>
    {editing && <ComboForm key={editing.id || "new"} draft={editing} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); reload(); }}/>}
    <Feedback error={action.error} notice={action.notice}/>
    {error && <p className="alert" role="alert">{error} <button onClick={reload}>Try again</button></p>}
    <section className="catalog-panel"><div className="table-wrap" aria-busy={loading}><table><thead><tr><th>Name</th><th>Products</th><th>Price</th><th>Status</th><th/></tr></thead>
      <tbody>{data?.map(c => { const [label, tone] = state(c); return <tr key={c.id}><td><strong>{c.name}</strong><small>{c.kind === "gift" ? "Gift box" : "Combo pack"}{c.occasion ? ` · ${c.occasion}` : ""}</small></td>
        <td>{c.items.map(i => <div key={i.product_id}>{i.quantity} × {i.name}{!i.published ? " (not published)" : !i.available ? " (not enough stock)" : ""}</div>)}</td>
        <td>{inr(c.price)}<small>{c.saving_percent}% off {inr(c.regular_price)}</small></td><td><span className={`ops-pill tone-${tone}`}>{label}</span></td>
        <td className="ops-row-actions"><button className="secondary" onClick={() => setEditing(c)}>Edit</button><button className="secondary" disabled={action.busy} onClick={() => void remove(c)}>Delete</button></td></tr>; })}</tbody></table>
      {loading && !data ? <p className="empty" role="status">Loading…</p> : data?.length === 0 && <p className="empty">No combos yet. Create one, such as a starter pack or a festival gift box.</p>}</div></section>
  </main>;
}

function ComboForm({ draft, onClose, onSaved }: { draft: Draft; onClose: () => void; onSaved: () => void }) {
  const [c, setC] = useState(draft);
  const action = useAction();
  const set = <K extends keyof Draft>(key: K, value: Draft[K]) => setC(current => ({ ...current, [key]: value }));
  const regular = c.items.reduce((sum, i) => sum + Number(i.price) * i.quantity, 0), saving = Math.floor(regular * c.saving_percent) / 100;
  const units = c.items.reduce((sum, i) => sum + i.quantity, 0);
  async function save(event: FormEvent) {
    event.preventDefault();
    const body = { name: c.name, description: c.description, kind: c.kind, occasion: c.occasion, saving_percent: c.saving_percent, active: c.active,
      items: c.items.map(i => ({ product_id: i.product_id, quantity: i.quantity })), ...(c.id ? { version: c.version } : {}) };
    const done = await action.run(() => request(`/api/warehouse/combos${c.id ? `/${c.id}` : ""}`, { method: c.id ? "PUT" : "POST", body: JSON.stringify(body) }));
    if (done) onSaved();
  }
  return <form className="catalog-panel ops-card ops-form" onSubmit={save}><h2>{c.id ? `Edit ${draft.name}` : "New combo"}</h2>
    <div className="ops-grid">
      <label>Name<input required minLength={3} maxLength={80} value={c.name} onChange={e => set("name", e.target.value)} placeholder="e.g. Millet starter pack"/></label>
      <label>Type<select value={c.kind} onChange={e => set("kind", e.target.value as Draft["kind"])}><option value="combo">Combo pack</option><option value="gift">Gift box</option></select></label>
      <label>Occasion <span className="ops-muted">(optional)</span><input maxLength={60} value={c.occasion} onChange={e => set("occasion", e.target.value)} placeholder="e.g. Pongal"/></label>
      <label>Saving (%)<input required type="number" min="1" max="50" step="1" value={c.saving_percent || ""} onChange={e => set("saving_percent", Number(e.target.value))}/></label>
      <label className="ops-wide">Description <span className="ops-muted">(shown to customers)</span><textarea rows={2} maxLength={400} value={c.description} onChange={e => set("description", e.target.value)}/></label>
    </div>
    <h3>Products</h3>
    {c.items.length > 0 && <div className="table-wrap"><table><thead><tr><th>Product</th><th>Price</th><th>Quantity</th><th/></tr></thead><tbody>{c.items.map(i => <tr key={i.product_id}><td><strong>{i.name}</strong><small>{i.pack_size}{i.published ? "" : " · not published"}</small></td><td>{inr(i.price)}</td>
      <td><input aria-label={`Quantity of ${i.name}`} type="number" required min="1" max="20" value={i.quantity || ""} onChange={e => set("items", c.items.map(other => other === i ? { ...i, quantity: Number(e.target.value) } : other))}/></td>
      <td><button type="button" className="secondary" onClick={() => set("items", c.items.filter(other => other !== i))}>Remove</button></td></tr>)}</tbody></table></div>}
    {c.items.length < 12 && <ProductPicker taken={c.items.map(i => i.product_id)} onPick={p => set("items", [...c.items, { product_id: p.id, quantity: 1, name: p.name, pack_size: p.pack_size, price: p.price, published: p.status === "published", available: true }])}/>}
    {units >= 2 && <p>Customers pay <strong>{inr(regular - saving)}</strong> instead of {inr(regular)}, saving {inr(saving)}. This follows your current product prices.</p>}
    <label className="ops-check"><input type="checkbox" checked={c.active} onChange={e => set("active", e.target.checked)}/>On sale in the store</label>
    <Feedback error={action.error}/>
    <div className="ops-buttons"><button className="primary" disabled={action.busy || units < 2}>{action.busy ? "Saving…" : units < 2 ? "Add at least two items" : "Save combo"}</button><button type="button" className="secondary" onClick={onClose}>Cancel</button></div>
  </form>;
}

function ProductPicker({ taken, onPick }: { taken: number[]; onPick: (product: Product) => void }) {
  const [query, setQuery] = useState(""), [found, setFound] = useState<Product[] | null>(null), [error, setError] = useState("");
  useEffect(() => {
    const q = query.trim();
    setError("");
    if (q.length < 2) { setFound(null); return; }
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      request<ProductPage>(`/api/warehouse/products?q=${encodeURIComponent(q)}&page_size=8`, { signal: controller.signal })
        .then(page => setFound(page.items)).catch(e => { if (!controller.signal.aborted) setError((e as Error).message); });
    }, 250);
    return () => { window.clearTimeout(timer); controller.abort(); };
  }, [query]);
  const choices = found?.filter(p => !taken.includes(p.id));
  return <div><label>Add a product<input type="search" value={query} onChange={e => setQuery(e.target.value)} onKeyDown={e => { if (e.key === "Enter") e.preventDefault(); }} placeholder="Search by name or SKU"/></label>
    {error && <p className="alert" role="alert">{error}</p>}
    {choices && (choices.length ? <ul className="ops-items">{choices.map(p => <li key={p.id} className="ops-pick"><span>{p.name} <small>{[p.pack_size, inr(p.price), p.status === "published" ? `${p.stock} in stock` : "not published"].join(" · ")}</small></span><button type="button" className="secondary" onClick={() => { onPick(p); setQuery(""); }}>Add</button></li>)}</ul> : <p className="ops-muted">No other products match.</p>)}
  </div>;
}
