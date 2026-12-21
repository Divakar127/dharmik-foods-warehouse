"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { request } from "../lib/api";
import { Feedback, Heading, inr, useAction, useResource, when } from "./ops-shared";

type Ret = { id: string; number: string; order_id: string; order_number: string; status: string; reason_label: string; details: string; resolution: string;
  items: { product_id: number; name: string; sku: string; quantity: number; unit_price: string }[]; refund_amount: string; created_at: string;
  replacement_order_number: string; customer: { name: string; phone: string }; payment_method: string; next_actions: string[]; restocked: boolean;
  events: { at: string; status: string; note: string }[] };
type Page = { items: Ret[]; total: number; counts: Record<string, number> };
const TABS: [string, string][] = [["requested", "New requests"], ["approved", "Approved"], ["received", "Received"], ["refunded", "Refunded"], ["replaced", "Replaced"], ["rejected", "Rejected"], ["", "All"]];

export function ReturnsDesk() {
  const [status, setStatus] = useState("requested");
  const { data, error, loading, reload } = useResource<Page>(`/api/warehouse/returns?status=${status}`);
  const [focus, setFocus] = useState("");
  useEffect(() => { const id = new URLSearchParams(location.search).get("focus"); if (id) { setFocus(id); setStatus(""); } }, []);
  return <main className="ops-page">
    <Heading eyebrow="SALES" title="Returns & replacements" text="Customer return requests for delivered orders. Approve, refund or send a replacement."><button className="secondary" disabled={loading} onClick={reload}>Refresh</button></Heading>
    <div className="ops-tabs" role="group" aria-label="Return status">{TABS.map(([key, label]) => <button key={key || "all"} aria-pressed={status === key} onClick={() => setStatus(key)}><span>{label}</span>{key && <strong>{data?.counts[key] ?? "–"}</strong>}</button>)}</div>
    {error && <p className="alert" role="alert">{error} <button onClick={reload}>Try again</button></p>}
    {loading && !data ? <p className="empty" role="status">Loading returns…</p> : data?.items.length ? <div className="ops-stack">{data.items.map(r => <ReturnCard key={r.id} ret={r} highlighted={focus === r.id} onChange={reload}/>)}</div> : <p className="empty">No returns here.</p>}
  </main>;
}

function ReturnCard({ ret, highlighted, onChange }: { ret: Ret; highlighted: boolean; onChange: () => void }) {
  const action = useAction();
  const [note, setNote] = useState(""), [restock, setRestock] = useState(false), [amount, setAmount] = useState(""), [reference, setReference] = useState(""), [mode, setMode] = useState("");
  const manual = ret.payment_method !== "online";
  async function act(name: string) {
    const body = { action: name, from_status: ret.status, note, restock, refund_amount: amount || undefined, reference };
    const result = await action.run(() => request(`/api/warehouse/returns/${ret.id}/action`, { method: "POST", body: JSON.stringify(body) }), "Saved.");
    if (result) { setMode(""); onChange(); }
  }
  return <article className={`catalog-panel ops-card ops-return${highlighted ? " is-highlighted" : ""}`}>
    <div className="ops-card-head"><div><h2>{ret.number} <span className={`ops-pill tone-${ret.status === "requested" ? "warn" : ret.status === "rejected" ? "danger" : ["refunded", "replaced"].includes(ret.status) ? "ok" : "info"}`}>{ret.status}</span></h2>
      <p className="ops-muted">Order <Link className="ops-link" href={`/orders/${ret.order_id}`}>{ret.order_number}</Link> · {ret.customer.name} · {ret.customer.phone} · {when(ret.created_at)}</p></div>
      <div className="ops-return-ask"><strong>{ret.resolution === "refund" ? `Refund ${inr(ret.refund_amount)}` : "Replacement"}</strong><small>{manual ? "Cash on delivery order" : "Paid online"}</small></div></div>
    <p><strong>{ret.reason_label}:</strong> {ret.details}</p>
    <ul className="ops-items">{ret.items.map(i => <li key={i.product_id}>{i.quantity} × {i.name} <small>{i.sku} · {inr(i.unit_price)} each</small></li>)}</ul>
    {ret.replacement_order_number && <p className="ops-muted">Replacement order {ret.replacement_order_number}</p>}
    {ret.next_actions.length > 0 && <div className="ops-buttons">
      {ret.next_actions.includes("approve") && <button className="primary" disabled={action.busy} onClick={() => void act("approve")}>Approve</button>}
      {ret.next_actions.includes("receive") && <button className="secondary" disabled={action.busy} onClick={() => setMode("receive")}>Mark goods received</button>}
      {ret.next_actions.includes("refund") && <button className={ret.resolution === "refund" ? "primary" : "secondary"} disabled={action.busy} onClick={() => setMode("refund")}>Refund</button>}
      {ret.next_actions.includes("replace") && <button className={ret.resolution === "replacement" ? "primary" : "secondary"} disabled={action.busy} onClick={() => setMode("replace")}>Send replacement</button>}
      {ret.next_actions.includes("reject") && <button className="secondary ops-danger" disabled={action.busy} onClick={() => setMode("reject")}>Reject</button>}
    </div>}
    {mode && <div className="ops-confirm ops-form">
      {mode === "receive" && <label className="ops-check"><input type="checkbox" checked={restock} onChange={e => setRestock(e.target.checked)}/>Return units to stock (only sealed, saleable packs)</label>}
      {mode === "refund" && <div className="ops-grid"><label>Amount (₹)<input type="number" step="0.01" min="0.01" placeholder={ret.refund_amount} value={amount} onChange={e => setAmount(e.target.value)}/></label>
        {manual && <label>UPI / bank reference<input required maxLength={120} value={reference} onChange={e => setReference(e.target.value)} placeholder="Pay the customer, then record it"/></label>}
        <p className="ops-muted ops-wide">{manual ? "COD refunds are paid outside the store; this records it." : "Refunds through Razorpay to the original payment method."} Suggested amount includes the item's share of any discount.</p></div>}
      {mode === "replace" && <p className="ops-muted">Creates a free order with these items; stock is taken now and it appears under Orders → To pack &amp; ship.</p>}
      <label>{mode === "reject" ? "Reason for the customer (required)" : "Note (optional)"}<input value={note} maxLength={500} required={mode === "reject"} onChange={e => setNote(e.target.value)}/></label>
      <div className="ops-buttons"><button className="primary" disabled={action.busy || (mode === "reject" && !note) || (mode === "refund" && manual && !reference)} onClick={() => void act(mode)}>{action.busy ? "Saving…" : "Confirm"}</button><button className="secondary" onClick={() => setMode("")}>Back</button></div>
    </div>}
    <Feedback error={action.error}/>
    <details className="ops-history"><summary>History ({ret.events.length})</summary><ul className="ops-timeline">{[...ret.events].reverse().map((e, i) => <li key={i}><strong>{e.note}</strong><small>{when(e.at)}</small></li>)}</ul></details>
  </article>;
}
