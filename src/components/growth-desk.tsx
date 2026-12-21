"use client";
import { useEffect, useState, type FormEvent } from "react";
import { request } from "../lib/api";
import { Feedback, Heading, useAction, useResource } from "./ops-shared";

/* Delivery slots ----------------------------------------------------------- */
type Window = { id: string; label: string; start: string; end: string; capacity: number };
type SlotSettings = { enabled: boolean; days_ahead: number; lead_hours: number; closed_weekdays: number[]; windows: Window[] };
type SlotState = { settings: SlotSettings; schedule: { date: string; closed?: boolean; windows: { id: string; label: string; booked: number; capacity: number }[] }[] };
const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

function slug(label: string, taken: string[]) {
  const base = label.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 20) || "slot";
  let id = base, n = 2;
  while (taken.includes(id)) id = `${base}-${n++}`;
  return id;
}

export function SlotSettingsPanel() {
  const { data, setData, error } = useResource<SlotState>("/api/warehouse/slot-settings");
  const [form, setForm] = useState<SlotSettings | null>(null);
  const action = useAction();
  useEffect(() => { if (data) setForm(data.settings); }, [data]);
  if (error) return <p className="alert" role="alert">{error}</p>;
  if (!form || !data) return null;
  const setWindow = (index: number, patch: Partial<Window>) => setForm({ ...form, windows: form.windows.map((w, i) => i === index ? { ...w, ...patch } : w) });
  function addWindow() {
    const label = `Slot ${form!.windows.length + 1}`;
    setForm({ ...form!, windows: [...form!.windows, { id: slug(label, form!.windows.map(w => w.id)), label, start: "10:00", end: "13:00", capacity: 20 }] });
  }
  async function save(event: FormEvent) {
    event.preventDefault();
    const result = await action.run(() => request<SlotState>("/api/warehouse/slot-settings", { method: "PUT", body: JSON.stringify(form) }), "Delivery slots saved.");
    if (result) setData(result);
  }
  return <form className="catalog-panel ops-card ops-form" onSubmit={save}><h2>Delivery slots</h2>
    <p className="ops-muted">Customers pick a window at checkout. Each window takes up to its capacity of orders per day; cancelled orders give their place back. Times are India time.</p>
    <div className="ops-grid">
      <label className="ops-check"><input type="checkbox" checked={form.enabled} onChange={e => setForm({ ...form, enabled: e.target.checked })}/>Ask customers to choose a delivery slot</label>
      <label>Days offered ahead<input type="number" min="1" max="14" value={form.days_ahead} onChange={e => setForm({ ...form, days_ahead: Number(e.target.value) })}/></label>
      <label>Minimum notice (hours before a window starts)<input type="number" min="0" max="72" value={form.lead_hours} onChange={e => setForm({ ...form, lead_hours: Number(e.target.value) })}/></label>
    </div>
    <fieldset className="ops-weekdays"><legend>No deliveries on</legend>{WEEKDAYS.map((name, index) => <label key={name} className="ops-check">
      <input type="checkbox" checked={form.closed_weekdays.includes(index)} onChange={e => setForm({ ...form, closed_weekdays: e.target.checked ? [...form.closed_weekdays, index] : form.closed_weekdays.filter(d => d !== index) })}/>{name}</label>)}</fieldset>
    <div className="table-wrap"><table className="ops-slot-table"><caption className="sr-only">Delivery windows</caption>
      <thead><tr><th>Name</th><th>From</th><th>To</th><th>Orders per day</th><th><span className="sr-only">Remove</span></th></tr></thead>
      <tbody>{form.windows.map((w, i) => <tr key={w.id}>
        <td><input aria-label="Window name" value={w.label} maxLength={40} required onChange={e => setWindow(i, { label: e.target.value })}/></td>
        <td><input aria-label={`${w.label} starts`} type="time" value={w.start} required onChange={e => setWindow(i, { start: e.target.value })}/></td>
        <td><input aria-label={`${w.label} ends`} type="time" value={w.end} required onChange={e => setWindow(i, { end: e.target.value })}/></td>
        <td><input aria-label={`${w.label} capacity`} type="number" min="0" max="10000" value={w.capacity} onChange={e => setWindow(i, { capacity: Number(e.target.value) })}/></td>
        <td><button type="button" className="secondary" onClick={() => setForm({ ...form, windows: form.windows.filter((_, j) => j !== i) })}>Remove</button></td>
      </tr>)}</tbody></table></div>
    <button type="button" className="secondary" onClick={addWindow} disabled={form.windows.length >= 8}>Add window</button>
    <Feedback error={action.error} notice={action.notice}/>
    <button className="primary" disabled={action.busy}>{action.busy ? "Saving…" : "Save delivery slots"}</button>
    {data.settings.enabled && data.schedule.length > 0 && <div className="table-wrap ops-slot-schedule"><table><caption>Bookings for the next 7 days</caption>
      <thead><tr><th>Date</th>{data.settings.windows.map(w => <th key={w.id}>{w.label}</th>)}</tr></thead>
      <tbody>{data.schedule.map(d => <tr key={d.date}><td>{new Date(d.date + "T00:00:00").toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" })}</td>
        {d.closed && d.windows.every(w => !w.booked) ? <td colSpan={d.windows.length} className="ops-muted">No deliveries</td>
          : d.windows.map(w => <td key={w.id} className={w.booked >= w.capacity ? "is-full" : undefined}>{w.booked} / {w.capacity}</td>)}</tr>)}</tbody></table></div>}
  </form>;
}

/* Loyalty and referrals ----------------------------------------------------- */
type Loyalty = { enabled: boolean; earn_per_100: number; point_value: string; max_redeem_percent: number; min_redeem_points: number; referrals_enabled: boolean; referrer_points: number; referee_points: number };

function LoyaltyPanel() {
  const { data, setData, error } = useResource<Loyalty>("/api/warehouse/loyalty-settings");
  const [form, setForm] = useState<Loyalty | null>(null);
  const action = useAction();
  useEffect(() => { if (data) setForm(data); }, [data]);
  if (error) return <p className="alert" role="alert">{error}</p>;
  if (!form) return null;
  async function save(event: FormEvent) {
    event.preventDefault();
    const result = await action.run(() => request<Loyalty>("/api/warehouse/loyalty-settings", { method: "PUT", body: JSON.stringify(form) }), "Rewards saved.");
    if (result) setData(result);
  }
  const rate = (form.earn_per_100 * Number(form.point_value || 0)).toFixed(2).replace(/\.00$/, "");
  return <form className="catalog-panel ops-card ops-form" onSubmit={save}><h2>Reward points</h2>
    <p className="ops-muted">Points are added when an order is delivered and taken back in proportion to any refund. Points spent on an order that is cancelled are returned.</p>
    <div className="ops-grid">
      <label className="ops-check"><input type="checkbox" checked={form.enabled} onChange={e => setForm({ ...form, enabled: e.target.checked })}/>Run reward points</label>
      <label>Points per ₹100 paid<input type="number" min="0" max="50" value={form.earn_per_100} onChange={e => setForm({ ...form, earn_per_100: Number(e.target.value) })}/></label>
      <label>Value of 1 point (₹)<input type="number" min="0.01" max="100" step="0.01" value={form.point_value} onChange={e => setForm({ ...form, point_value: e.target.value })}/></label>
      <label>Most of a bill payable with points (%)<input type="number" min="1" max="90" value={form.max_redeem_percent} onChange={e => setForm({ ...form, max_redeem_percent: Number(e.target.value) })}/></label>
      <label>Fewest points usable at once<input type="number" min="1" value={form.min_redeem_points} onChange={e => setForm({ ...form, min_redeem_points: Number(e.target.value) })}/></label>
    </div>
    <p className="ops-muted">Customers get back ₹{rate} for every ₹100 they spend.</p>
    <h3>Referrals</h3>
    <div className="ops-grid">
      <label className="ops-check"><input type="checkbox" checked={form.referrals_enabled} onChange={e => setForm({ ...form, referrals_enabled: e.target.checked })}/>Let customers invite friends with a referral code</label>
      <label>Points for the person who refers<input type="number" min="0" value={form.referrer_points} onChange={e => setForm({ ...form, referrer_points: Number(e.target.value) })}/></label>
      <label>Welcome points for the new customer<input type="number" min="0" value={form.referee_points} onChange={e => setForm({ ...form, referee_points: Number(e.target.value) })}/></label>
    </div>
    <p className="ops-muted">Both are paid once, when the new customer's first order is delivered. A code can only be added before someone's first order.</p>
    <Feedback error={action.error} notice={action.notice}/>
    <button className="primary" disabled={action.busy}>{action.busy ? "Saving…" : "Save rewards"}</button>
  </form>;
}

/* WhatsApp reminders --------------------------------------------------------- */
type Reminders = { cart_enabled: boolean; cart_delay_hours: number; cart_quiet_days: number; cart_template_ready: boolean; repeat_template_ready: boolean;
  opted_in_customers: number; active_repeat_plans: number; last_30_days: { cart_reminders_sent: number; orders_recovered: number; repeat_reminders_sent: number } };

function RemindersPanel() {
  const { data, setData, error } = useResource<Reminders>("/api/warehouse/reminder-settings");
  const [form, setForm] = useState<Pick<Reminders, "cart_enabled" | "cart_delay_hours" | "cart_quiet_days"> | null>(null);
  const action = useAction();
  useEffect(() => { if (data) setForm({ cart_enabled: data.cart_enabled, cart_delay_hours: data.cart_delay_hours, cart_quiet_days: data.cart_quiet_days }); }, [data]);
  if (error) return <p className="alert" role="alert">{error}</p>;
  if (!form || !data) return null;
  async function save(event: FormEvent) {
    event.preventDefault();
    const result = await action.run(() => request<Reminders>("/api/warehouse/reminder-settings", { method: "PUT", body: JSON.stringify(form) }), "Reminder settings saved.");
    if (result) setData(result);
  }
  const stats = data.last_30_days;
  return <form className="catalog-panel ops-card ops-form" onSubmit={save}><h2>WhatsApp reminders</h2>
    <div className="ops-tiles">
      <div className="ops-tile"><span>Customers opted in</span><strong>{data.opted_in_customers}</strong><small>Agreed to WhatsApp updates</small></div>
      <div className="ops-tile"><span>Cart reminders · 30 days</span><strong>{stats.cart_reminders_sent}</strong><small>{stats.orders_recovered} orders placed after one</small></div>
      <div className="ops-tile"><span>Regular orders</span><strong>{data.active_repeat_plans}</strong><small>{stats.repeat_reminders_sent} reminders sent in 30 days</small></div>
    </div>
    {!data.cart_template_ready && <p className="alert" role="status">Abandoned-cart messages need an approved WhatsApp template. Set WHATSAPP_CART_TEMPLATE in the backend settings (body: first name, item count, cart total; URL button ending in /cart).</p>}
    {!data.repeat_template_ready && <p className="alert" role="status">Regular-order reminders show on the customer's account page. To also send them on WhatsApp, set WHATSAPP_REPEAT_TEMPLATE (body: first name, items, order number; URL button ending in the order path).</p>}
    <div className="ops-grid">
      <label className="ops-check"><input type="checkbox" checked={form.cart_enabled} onChange={e => setForm({ ...form, cart_enabled: e.target.checked })}/>Remind opted-in customers about items left in their cart</label>
      <label>Wait after the cart was last changed (hours)<input type="number" min="1" max="72" value={form.cart_delay_hours} onChange={e => setForm({ ...form, cart_delay_hours: Number(e.target.value) })}/></label>
      <label>At most one cart reminder per customer every (days)<input type="number" min="1" max="30" value={form.cart_quiet_days} onChange={e => setForm({ ...form, cart_quiet_days: Number(e.target.value) })}/></label>
    </div>
    <p className="ops-muted">Only signed-in customers who turned on WhatsApp updates get cart reminders, once per cart. Nothing is charged automatically for regular orders.</p>
    <Feedback error={action.error} notice={action.notice}/>
    <button className="primary" disabled={action.busy}>{action.busy ? "Saving…" : "Save reminder settings"}</button>
  </form>;
}

export function GrowthDesk() {
  return <main className="ops-page">
    <Heading eyebrow="SALES" title="Rewards & reminders" text="Reward points, referrals and WhatsApp reminders that bring customers back."/>
    <LoyaltyPanel/>
    <RemindersPanel/>
  </main>;
}
