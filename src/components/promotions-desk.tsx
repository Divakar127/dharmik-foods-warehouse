"use client";
import { useEffect, useState, type FormEvent } from "react";
import { request } from "../lib/api";
import { Feedback, Heading, inr, useAction, useResource } from "./ops-shared";
import { SlotSettingsPanel } from "./growth-desk";

type Coupon = { code: string; description: string; kind: "percent" | "fixed"; value: string; max_discount: string | null; min_subtotal: string; starts_on: string | null; ends_on: string | null;
  usage_limit: number | null; per_customer_limit: number; first_order_only: boolean; active: boolean; used_count: number };
type Settings = { cod_enabled: boolean; cod_max_order_value: string; cod_requires_verified_phone: boolean; return_window_days: number };
const blank: Coupon = { code: "", description: "", kind: "percent", value: "10", max_discount: null, min_subtotal: "0", starts_on: null, ends_on: null, usage_limit: null, per_customer_limit: 1, first_order_only: false, active: true, used_count: 0 };

function summary(c: Coupon) {
  const value = c.kind === "percent" ? `${Number(c.value)}% off${c.max_discount ? ` (max ${inr(c.max_discount)})` : ""}` : `${inr(c.value)} off`;
  return [value, Number(c.min_subtotal) > 0 ? `orders over ${inr(c.min_subtotal)}` : "", c.first_order_only ? "first order only" : ""].filter(Boolean).join(" · ");
}
function state(c: Coupon) {
  const today = new Date().toISOString().slice(0, 10);
  if (!c.active) return ["Paused", "muted"];
  if (c.ends_on && c.ends_on < today) return ["Expired", "muted"];
  if (c.starts_on && c.starts_on > today) return ["Scheduled", "info"];
  if (c.usage_limit != null && c.used_count >= c.usage_limit) return ["Used up", "muted"];
  return ["Live", "ok"];
}

export function PromotionsDesk() {
  const { data, error, loading, reload } = useResource<Coupon[]>("/api/warehouse/coupons");
  const [editing, setEditing] = useState<Coupon | null>(null), [isNew, setIsNew] = useState(false);
  return <main className="ops-page">
    <Heading eyebrow="SALES" title="Promotions & checkout" text="Promo codes, cash on delivery, delivery slots and the return window."><button className="primary" onClick={() => { setEditing({ ...blank }); setIsNew(true); }}>New promo code</button></Heading>
    <CheckoutRules/>
    <SlotSettingsPanel/>
    {editing && <CouponForm coupon={editing} isNew={isNew} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); reload(); }}/>}
    {error && <p className="alert" role="alert">{error} <button onClick={reload}>Try again</button></p>}
    <section className="catalog-panel"><div className="table-wrap" aria-busy={loading}><table><thead><tr><th>Code</th><th>Offer</th><th>Dates</th><th>Used</th><th>Status</th><th/></tr></thead>
      <tbody>{data?.map(c => { const [label, tone] = state(c); return <tr key={c.code}><td><strong className="ops-code">{c.code}</strong><small>{c.description}</small></td><td>{summary(c)}</td><td>{c.starts_on || "now"} → {c.ends_on || "no end"}</td>
        <td>{c.used_count}{c.usage_limit != null ? ` / ${c.usage_limit}` : ""}<small>{c.per_customer_limit} per customer</small></td><td><span className={`ops-pill tone-${tone}`}>{label}</span></td><td><button className="secondary" onClick={() => { setEditing(c); setIsNew(false); }}>Edit</button></td></tr>; })}</tbody></table>
      {loading ? <p className="empty" role="status">Loading…</p> : data?.length === 0 && <p className="empty">No promo codes yet.</p>}</div></section>
  </main>;
}

function CouponForm({ coupon, isNew, onClose, onSaved }: { coupon: Coupon; isNew: boolean; onClose: () => void; onSaved: () => void }) {
  const [c, setC] = useState(coupon);
  const action = useAction();
  const set = <K extends keyof Coupon>(key: K, value: Coupon[K]) => setC({ ...c, [key]: value });
  async function save(event: FormEvent) {
    event.preventDefault();
    const body = { description: c.description, kind: c.kind, value: c.value, max_discount: c.kind === "percent" && c.max_discount ? c.max_discount : null, min_subtotal: c.min_subtotal || "0",
      starts_on: c.starts_on || null, ends_on: c.ends_on || null, usage_limit: c.usage_limit || null, per_customer_limit: c.per_customer_limit, first_order_only: c.first_order_only, active: c.active };
    const ok = await action.run(() => isNew ? request("/api/warehouse/coupons", { method: "POST", body: JSON.stringify({ ...body, code: c.code }) })
      : request(`/api/warehouse/coupons/${c.code}`, { method: "PUT", body: JSON.stringify(body) }));
    if (ok) onSaved();
  }
  return <form className="catalog-panel ops-card ops-form" onSubmit={save}><h2>{isNew ? "New promo code" : `Edit ${c.code}`}</h2>
    <div className="ops-grid">
      {isNew && <label>Code<input required value={c.code} pattern="[A-Za-z0-9][A-Za-z0-9_-]{2,23}" maxLength={24} onChange={e => set("code", e.target.value.toUpperCase())} placeholder="e.g. DIWALI10"/></label>}
      <label>Description <span className="ops-muted">(shown to customers)</span><input value={c.description} maxLength={200} onChange={e => set("description", e.target.value)}/></label>
      <label>Type<select value={c.kind} onChange={e => set("kind", e.target.value as Coupon["kind"])}><option value="percent">Percentage off</option><option value="fixed">Fixed amount off</option></select></label>
      <label>{c.kind === "percent" ? "Percent (max 90)" : "Amount (₹)"}<input required type="number" step="0.01" min="0.01" max={c.kind === "percent" ? 90 : 100000} value={c.value} onChange={e => set("value", e.target.value)}/></label>
      {c.kind === "percent" && <label>Maximum discount (₹) <span className="ops-muted">(optional)</span><input type="number" step="0.01" min="0.01" value={c.max_discount || ""} onChange={e => set("max_discount", e.target.value || null)}/></label>}
      <label>Minimum order (₹)<input type="number" step="0.01" min="0" value={c.min_subtotal} onChange={e => set("min_subtotal", e.target.value)}/></label>
      <label>Starts on<input type="date" value={c.starts_on || ""} onChange={e => set("starts_on", e.target.value || null)}/></label>
      <label>Ends on<input type="date" value={c.ends_on || ""} onChange={e => set("ends_on", e.target.value || null)}/></label>
      <label>Total uses <span className="ops-muted">(blank = unlimited)</span><input type="number" min="1" value={c.usage_limit ?? ""} onChange={e => set("usage_limit", e.target.value ? Number(e.target.value) : null)}/></label>
      <label>Uses per customer<input type="number" min="1" max="100" required value={c.per_customer_limit} onChange={e => set("per_customer_limit", Number(e.target.value))}/></label>
      <label className="ops-check"><input type="checkbox" checked={c.first_order_only} onChange={e => set("first_order_only", e.target.checked)}/>First order only</label>
      <label className="ops-check"><input type="checkbox" checked={c.active} onChange={e => set("active", e.target.checked)}/>Active</label>
    </div>
    <Feedback error={action.error}/>
    <div className="ops-buttons"><button className="primary" disabled={action.busy}>{action.busy ? "Saving…" : "Save promo code"}</button><button type="button" className="secondary" onClick={onClose}>Cancel</button></div>
  </form>;
}

function CheckoutRules() {
  const { data, setData, error } = useResource<Settings>("/api/warehouse/checkout-settings");
  const [form, setForm] = useState<Settings | null>(null);
  const action = useAction();
  useEffect(() => { if (data) setForm(data); }, [data]);
  if (error) return <p className="alert" role="alert">{error}</p>;
  if (!form) return null;
  async function save(event: FormEvent) {
    event.preventDefault();
    const result = await action.run(() => request<Settings>("/api/warehouse/checkout-settings", { method: "PUT", body: JSON.stringify(form) }), "Checkout rules saved.");
    if (result) setData(result);
  }
  return <form className="catalog-panel ops-card ops-form" onSubmit={save}><h2>Checkout rules</h2>
    <div className="ops-grid">
      <label className="ops-check"><input type="checkbox" checked={form.cod_enabled} onChange={e => setForm({ ...form, cod_enabled: e.target.checked })}/>Offer cash on delivery</label>
      <label>COD limit per order (₹)<input type="number" step="1" min="1" value={form.cod_max_order_value} onChange={e => setForm({ ...form, cod_max_order_value: e.target.value })}/></label>
      <label className="ops-check"><input type="checkbox" checked={form.cod_requires_verified_phone} onChange={e => setForm({ ...form, cod_requires_verified_phone: e.target.checked })}/>COD only for WhatsApp-verified phone numbers (fewer fake orders)</label>
      <label>Return window after delivery (days)<input type="number" min="0" max="60" value={form.return_window_days} onChange={e => setForm({ ...form, return_window_days: Number(e.target.value) })}/></label>
    </div>
    <p className="ops-muted">COD orders take stock immediately and are marked paid when delivered. The return window applies to orders delivered after you change it.</p>
    <Feedback error={action.error} notice={action.notice}/>
    <button className="primary" disabled={action.busy}>{action.busy ? "Saving…" : "Save checkout rules"}</button>
  </form>;
}
