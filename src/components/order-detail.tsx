"use client";
import Link from "next/link";
import { useState, type FormEvent } from "react";
import { request } from "../lib/api";
import { FULFILLMENT, Feedback, PAYMENT, Pill, inr, useAction, useResource, when, words } from "./ops-shared";

type Lot = { lot_id: string; lot_code: string; best_before: string | null; quantity: number };
type Line = { product_id: number; name: string; sku: string; pack_size: string; quantity: number; unit_price: string; line_total: string; lots?: Lot[] };
type Refund = { id: string; amount: string; status: string; method: string; reason: string; reference: string; error?: string; created_at: string };
type Order = { id: string; number: string; created_at: string; payment_status: string; payment_method: string; fulfillment_status: string; status_label: string;
  customer: { name: string; email: string; phone: string; phone_verified?: boolean }; shipping_address: Record<string, string>; items: Line[];
  subtotal: string; discount: string; combo_discount?: string; combos?: { id: string; name: string; sets: number; discount: string }[]; gift?: { recipient_phone: string; sender_name: string; message: string }; points_discount?: string; points_redeemed?: number; total: string; coupon?: { code: string }; delivery_slot?: { label: string; released?: boolean }; refunds: Refund[]; refundable: string; next_statuses: string[];
  events: { at: string; status: string; note: string; actor: string }[]; shipment?: { provider: string; courier: string; tracking_number: string; tracking_url: string; status_text?: string; activities: { at: string; status: string; location: string }[] };
  returns: { id: string; number: string; status: string; resolution: string }[]; replacement_for?: { order_number: string; return_number: string }; gateway_payment_id?: string; payment_instrument?: string };
type ShippingConfig = { shiprocket_configured: boolean; webhook_configured: boolean; defaults: { weight_kg: number; length_cm: number; breadth_cm: number; height_cm: number } };

const ACTION_LABEL: Record<string, string> = { processing: "Approve for packing", packed: "Mark packed", out_for_delivery: "Mark out for delivery", delivered: "Mark delivered", cancelled: "Cancel order", returned_to_origin: "Mark returned to origin (RTO)" };

export function OrderDetail({ id }: { id: string }) {
  const { data: order, setData, error, loading, reload } = useResource<Order>(`/api/warehouse/orders/${id}`);
  const { data: shipping } = useResource<ShippingConfig>("/api/warehouse/shipping/config");
  const action = useAction();
  const [confirm, setConfirm] = useState(""), [note, setNote] = useState(""), [restock, setRestock] = useState(true);
  const base = `/api/warehouse/orders/${id}`;
  async function move(to: string) {
    if (!order) return;
    const result = await action.run(() => request<Order>(`${base}/status`, { method: "POST", body: JSON.stringify({ to, from_status: order.fulfillment_status, note, restock }) }), `Order marked ${words(to)}.`);
    if (result) { setData(result); setConfirm(""); setNote(""); }
  }
  if (loading && !order) return <main className="ops-page"><p className="empty" role="status">Loading order…</p></main>;
  if (error || !order) return <main className="ops-page"><p className="alert" role="alert">{error || "Order not found"} <button onClick={reload}>Try again</button></p></main>;
  const shippable = order.fulfillment_status === "processing" || order.fulfillment_status === "packed";
  const moves = order.next_statuses.filter(s => s !== "shipped" && !(s === "processing" && order.fulfillment_status === "packed"));
  return <main className="ops-page order-detail">
    <div className="title-row ops-heading"><div><p className="eyebrow"><Link href="/orders">ORDERS</Link> / {order.number}</p><h1>{order.number}</h1>
      <p>{when(order.created_at)} · {order.payment_method === "cod" ? "Cash on delivery" : order.payment_method === "replacement" ? `Replacement for ${order.replacement_for?.order_number}` : "Paid online"}{order.payment_instrument ? ` (${order.payment_instrument})` : ""}</p>{order.delivery_slot && <p><strong>Deliver:</strong> {order.delivery_slot.label}{order.delivery_slot.released ? " (released)" : ""}</p>}</div>
      <div className="ops-heading-actions"><Pill map={PAYMENT} value={order.payment_status}/><Pill map={FULFILLMENT} value={order.fulfillment_status}/></div></div>
    <Feedback error={action.error} notice={action.notice}/>
    <div className="ops-columns">
      <div className="ops-main">
        <section className="catalog-panel ops-card"><h2>Next step</h2>
          {order.fulfillment_status === "on_hold" && <p className="ops-muted">Waiting for the customer to pay. Nothing to pack yet.</p>}
          {order.fulfillment_status === "review_required" && <p className="ops-warning">Payment arrived but stock or delivery changed (or the order had been cancelled). Approve it if you can fulfil it — stock is allocated now — or cancel to refund.</p>}
          {moves.length > 0 && <div className="ops-buttons">{moves.map(to => <button key={to} className={to === "cancelled" || to === "returned_to_origin" ? "secondary ops-danger" : "primary"} disabled={action.busy}
            onClick={() => to === "cancelled" || to === "returned_to_origin" ? setConfirm(to) : void move(to)}>{ACTION_LABEL[to] || words(to)}</button>)}</div>}
          {confirm && <div className="ops-confirm"><p><strong>{ACTION_LABEL[confirm]}?</strong> {confirm === "cancelled" ? (order.payment_status === "paid" && order.payment_method === "online" ? `Stock goes back and ${inr(order.refundable)} is refunded through Razorpay.` : "Stock goes back to inventory.") : "Use this when the courier brings the parcel back."}</p>
            <label>Note for the timeline<input value={note} maxLength={500} onChange={e => setNote(e.target.value)} placeholder={confirm === "cancelled" ? "Reason shown to the customer" : "Courier reason"}/></label>
            {confirm === "returned_to_origin" && <label className="ops-check"><input type="checkbox" checked={restock} onChange={e => setRestock(e.target.checked)}/>Put the units back into stock (only if the pack is sealed and saleable)</label>}
            <div className="ops-buttons"><button className="primary ops-danger-fill" disabled={action.busy} onClick={() => void move(confirm)}>{action.busy ? "Working…" : "Confirm"}</button><button className="secondary" onClick={() => setConfirm("")}>Back</button></div></div>}
          {shippable && <ShipmentForm order={order} config={shipping} onDone={setData}/>}
          {!moves.length && !shippable && order.fulfillment_status !== "on_hold" && <p className="ops-muted">No further status changes. {order.fulfillment_status === "delivered" ? "Returns are handled from the Returns page." : ""}</p>}
        </section>

        {order.shipment && <section className="catalog-panel ops-card"><div className="ops-card-head"><h2>Shipment</h2>{order.shipment.provider === "shiprocket" && <button className="secondary" disabled={action.busy} onClick={() => void action.run(() => request<Order>(`${base}/tracking`, { method: "POST" }).then(setData), "Tracking refreshed.")}>Refresh tracking</button>}</div>
          <dl className="ops-facts"><div><dt>Courier</dt><dd>{order.shipment.courier}</dd></div><div><dt>AWB</dt><dd>{order.shipment.tracking_number}</dd></div><div><dt>Booked via</dt><dd>{order.shipment.provider === "shiprocket" ? "Shiprocket" : "Entered by hand"}</dd></div>{order.shipment.status_text && <div><dt>Courier status</dt><dd>{order.shipment.status_text}</dd></div>}</dl>
          {order.shipment.tracking_url && <a className="ops-link" href={order.shipment.tracking_url} target="_blank" rel="noopener noreferrer">Open courier tracking ↗</a>}
          {order.shipment.activities.length > 0 && <ul className="ops-scans">{[...order.shipment.activities].reverse().map((a, i) => <li key={i}><strong>{a.status}</strong><small>{[a.location, a.at].filter(Boolean).join(" · ")}</small></li>)}</ul>}</section>}

        <section className="catalog-panel ops-card"><h2>Items</h2><div className="table-wrap"><table><thead><tr><th>Product</th><th>Qty</th><th>Unit</th><th>Amount</th><th>Lots drawn (for recalls)</th></tr></thead>
          <tbody>{order.items.map(line => <tr key={line.product_id}><td><strong>{line.name}</strong><small>{line.sku} · {line.pack_size}</small></td><td>{line.quantity}</td><td>{inr(line.unit_price)}</td><td>{inr(line.line_total)}</td>
            <td>{line.lots?.length ? line.lots.map(l => <small key={l.lot_id}>{l.lot_code} × {l.quantity}{l.best_before ? ` · BB ${l.best_before}` : ""}</small>) : <small className="ops-muted">Not lot-tracked</small>}</td></tr>)}</tbody></table></div>
          <dl className="ops-totals"><div><dt>Subtotal</dt><dd>{inr(order.subtotal)}</dd></div>{order.combos?.map(c => <div key={c.id}><dt>{c.name}{c.sets > 1 ? ` (× ${c.sets})` : ""}</dt><dd>−{inr(c.discount)}</dd></div>)}{Number(order.discount) - Number(order.combo_discount || 0) > 0.004 && <div><dt>Discount {order.coupon ? `(${order.coupon.code})` : ""}</dt><dd>−{inr(Number(order.discount) - Number(order.combo_discount || 0))}</dd></div>}{Number(order.points_discount || 0) > 0 && <div><dt>Reward points ({order.points_redeemed})</dt><dd>−{inr(order.points_discount!)}</dd></div>}<div className="ops-total"><dt>Total</dt><dd>{inr(order.total)}</dd></div></dl></section>

        <RefundPanel order={order} onDone={setData}/>
      </div>
      <aside className="ops-side">
        <section className="catalog-panel ops-card"><h2>Customer</h2><p><strong>{order.customer.name}</strong><br/>{order.customer.phone}{order.customer.phone_verified ? " ✓" : ""}<br/>{order.customer.email}</p>
          <h3>Deliver to</h3><p>{order.shipping_address.recipient}<br/>{order.shipping_address.line1}{order.shipping_address.line2 ? <><br/>{order.shipping_address.line2}</> : null}<br/>{order.shipping_address.city}, {order.shipping_address.state} {order.shipping_address.postal_code}{order.gift && <><br/>{order.gift.recipient_phone}</>}</p>
          {order.gift && <div className="ops-confirm ops-gift"><h3>This is a gift</h3><p>From <strong>{order.gift.sender_name}</strong></p>{order.gift.message ? <p className="ops-gift-message">{order.gift.message}</p> : <p>No message.</p>}<p className="ops-muted">{order.gift.message ? "Write the message on a card and put it in the parcel. " : ""}Leave out the bill and anything else that shows prices.</p></div>}</section>
        {order.returns.length > 0 && <section className="catalog-panel ops-card"><h2>Returns</h2>{order.returns.map(r => <p key={r.id}><Link className="ops-link" href={`/returns?focus=${r.id}`}>{r.number}</Link> · {r.resolution} · {words(r.status)}</p>)}</section>}
        <section className="catalog-panel ops-card"><h2>Timeline</h2><ul className="ops-timeline">{[...order.events].reverse().map((e, i) => <li key={i}><strong>{e.note}</strong><small>{when(e.at)} · {e.actor}</small></li>)}</ul></section>
      </aside>
    </div>
  </main>;
}

function ShipmentForm({ order, config, onDone }: { order: Order; config: ShippingConfig | null; onDone: (o: Order) => void }) {
  const action = useAction();
  const [mode, setMode] = useState<"manual" | "shiprocket">("manual");
  const [courier, setCourier] = useState(""), [awb, setAwb] = useState(""), [url, setUrl] = useState("");
  const d = config?.defaults;
  const [pkg, setPkg] = useState({ weight_kg: d?.weight_kg ?? 0.5, length_cm: d?.length_cm ?? 20, breadth_cm: d?.breadth_cm ?? 15, height_cm: d?.height_cm ?? 10 });
  async function submit(event: FormEvent) {
    event.preventDefault();
    const body = mode === "manual" ? { mode, from_status: order.fulfillment_status, courier, tracking_number: awb, tracking_url: url } : { mode, from_status: order.fulfillment_status, ...pkg };
    const result = await action.run(() => request<Order>(`/api/warehouse/orders/${order.id}/shipment`, { method: "POST", body: JSON.stringify(body) }), "Shipment created and order marked shipped.");
    if (result) onDone(result);
  }
  return <form className="ops-form ops-ship" onSubmit={submit}><h3>Ship this order</h3>
    <div className="ops-segment" role="group" aria-label="How to ship"><button type="button" aria-pressed={mode === "manual"} onClick={() => setMode("manual")}>Enter AWB by hand</button><button type="button" aria-pressed={mode === "shiprocket"} disabled={!config?.shiprocket_configured} onClick={() => setMode("shiprocket")} title={config?.shiprocket_configured ? "" : "Add Shiprocket credentials in backend settings"}>Book with Shiprocket</button></div>
    {mode === "manual" ? <div className="ops-grid"><label>Courier<input required value={courier} maxLength={80} onChange={e => setCourier(e.target.value)} placeholder="e.g. Delhivery, DTDC, India Post"/></label><label>Tracking / AWB number<input required value={awb} maxLength={60} pattern="[A-Za-z0-9-]+" onChange={e => setAwb(e.target.value.trim())}/></label><label className="ops-wide">Tracking link <span className="ops-muted">(optional, https)</span><input type="url" value={url} maxLength={500} pattern="https://.*" onChange={e => setUrl(e.target.value.trim())}/></label></div>
      : <div className="ops-grid"><label>Weight (kg)<input type="number" step="0.01" min="0.01" max="50" value={pkg.weight_kg} onChange={e => setPkg({ ...pkg, weight_kg: Number(e.target.value) })}/></label><label>Length (cm)<input type="number" min="1" max="200" value={pkg.length_cm} onChange={e => setPkg({ ...pkg, length_cm: Number(e.target.value) })}/></label><label>Breadth (cm)<input type="number" min="1" max="200" value={pkg.breadth_cm} onChange={e => setPkg({ ...pkg, breadth_cm: Number(e.target.value) })}/></label><label>Height (cm)<input type="number" min="1" max="200" value={pkg.height_cm} onChange={e => setPkg({ ...pkg, height_cm: Number(e.target.value) })}/></label>
        <p className="ops-muted ops-wide">Creates the order in Shiprocket ({order.payment_method === "cod" ? `COD, collect ${inr(order.total)}` : "prepaid"}) and assigns a courier. Print the label from the Shiprocket panel.</p></div>}
    <Feedback error={action.error}/>
    <button className="primary" disabled={action.busy}>{action.busy ? "Creating shipment…" : "Create shipment & mark shipped"}</button>
  </form>;
}

function RefundPanel({ order, onDone }: { order: Order; onDone: (o: Order) => void }) {
  const action = useAction();
  const [open, setOpen] = useState(false), [amount, setAmount] = useState(""), [reason, setReason] = useState(""), [reference, setReference] = useState("");
  const manual = order.payment_method !== "online";
  const canRefund = Number(order.refundable) > 0;
  if (!order.refunds.length && !canRefund) return null;
  async function submit(event: FormEvent) {
    event.preventDefault();
    const result = await action.run(() => request<Order>(`/api/warehouse/orders/${order.id}/refunds`, { method: "POST", body: JSON.stringify({ amount: amount || order.refundable, reason, reference }) }), manual ? "Refund recorded." : "Refund sent to Razorpay.");
    if (result) { onDone(result); setOpen(false); setAmount(""); setReason(""); setReference(""); }
  }
  return <section className="catalog-panel ops-card"><div className="ops-card-head"><h2>Refunds</h2>{canRefund && !open && <button className="secondary" onClick={() => setOpen(true)}>Issue refund</button>}</div>
    {order.refunds.map(r => <div key={r.id} className="ops-refund"><div><strong>{inr(r.amount)}</strong> · {r.reason}<small>{when(r.created_at)} · {r.method === "manual" ? `Manual · ${r.reference}` : "Razorpay"}{r.error ? ` · ${r.error}` : ""}</small></div>
      <span className={`ops-pill tone-${r.status === "processed" ? "ok" : r.status === "failed" ? "danger" : "warn"}`}>{r.status}</span>
      {r.status === "failed" && <button className="secondary" disabled={action.busy} onClick={() => void action.run(() => request<Order>(`/api/warehouse/orders/${order.id}/refunds/${r.id}/retry`, { method: "POST" }).then(onDone), "Refund retried.")}>Retry</button>}</div>)}
    {canRefund && <p className="ops-muted">Up to {inr(order.refundable)} can still be refunded.</p>}
    {open && <form className="ops-form" onSubmit={submit}><div className="ops-grid"><label>Amount (₹)<input type="number" step="0.01" min="0.01" max={order.refundable} placeholder={order.refundable} value={amount} onChange={e => setAmount(e.target.value)}/></label>
      <label>Reason<input required minLength={3} maxLength={300} value={reason} onChange={e => setReason(e.target.value)} placeholder="Shown on the order timeline"/></label>
      {manual && <label className="ops-wide">UPI / bank transfer reference<input required maxLength={120} value={reference} onChange={e => setReference(e.target.value)} placeholder="Pay the customer first, then record the reference"/></label>}</div>
      <Feedback error={action.error}/>
      <div className="ops-buttons"><button className="primary" disabled={action.busy}>{action.busy ? "Refunding…" : manual ? "Record refund" : "Refund through Razorpay"}</button><button type="button" className="secondary" onClick={() => setOpen(false)}>Cancel</button></div></form>}
    <Feedback notice={action.notice}/>
  </section>;
}
