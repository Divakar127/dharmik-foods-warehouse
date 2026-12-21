"use client";
import { useState } from "react";
import { request } from "../lib/api";
import { Feedback, Heading, day, useAction, useResource } from "./ops-shared";

type Review = { id: string; product_id: number; product_name: string; rating: number; title: string; body: string; author: string; order_number: string; status: string; reply: string; updated_at: string };
type Page = { items: Review[]; total: number; counts: Record<string, number> };

export function ReviewDesk() {
  const [status, setStatus] = useState("pending");
  const { data, error, loading, reload } = useResource<Page>(`/api/warehouse/reviews?status=${status}`);
  return <main className="ops-page">
    <Heading eyebrow="CATALOG" title="Reviews" text="Verified-purchase reviews wait here until you publish them. Edited reviews come back for another look."><button className="secondary" disabled={loading} onClick={reload}>Refresh</button></Heading>
    <div className="ops-tabs" role="group" aria-label="Review status">{([["pending", "To moderate"], ["approved", "Published"], ["rejected", "Rejected"]] as const).map(([key, label]) => <button key={key} aria-pressed={status === key} onClick={() => setStatus(key)}><span>{label}</span><strong>{data?.counts[key] ?? "–"}</strong></button>)}</div>
    {error && <p className="alert" role="alert">{error} <button onClick={reload}>Try again</button></p>}
    {loading && !data ? <p className="empty" role="status">Loading reviews…</p> : data?.items.length ? <div className="ops-stack">{data.items.map(r => <ReviewCard key={r.id} review={r} onChange={reload}/>)}</div> : <p className="empty">Nothing here.</p>}
  </main>;
}

function ReviewCard({ review, onChange }: { review: Review; onChange: () => void }) {
  const action = useAction();
  const [reply, setReply] = useState(review.reply);
  async function decide(status: "approved" | "rejected") {
    if (await action.run(() => request(`/api/warehouse/reviews/${review.id}/moderate`, { method: "POST", body: JSON.stringify({ status, reply }) }), status === "approved" ? "Published." : "Rejected.")) onChange();
  }
  return <article className="catalog-panel ops-card">
    <div className="ops-card-head"><div><h2><span className="ops-stars" aria-label={`${review.rating} out of 5`}>{"★".repeat(review.rating)}<span>{"★".repeat(5 - review.rating)}</span></span> {review.title}</h2>
      <p className="ops-muted">{review.product_name} · {review.author} · order {review.order_number} · {day(review.updated_at)}</p></div></div>
    {review.body ? <p className="ops-quote">{review.body}</p> : <p className="ops-muted">Rating only, no text.</p>}
    <label className="ops-form">Public reply <span className="ops-muted">(optional)</span><textarea rows={2} maxLength={1000} value={reply} onChange={e => setReply(e.target.value)}/></label>
    <div className="ops-buttons"><button className="primary" disabled={action.busy} onClick={() => void decide("approved")}>{review.status === "approved" ? "Save reply" : "Publish"}</button>
      {review.status !== "rejected" && <button className="secondary ops-danger" disabled={action.busy} onClick={() => void decide("rejected")}>Reject</button>}</div>
    <Feedback error={action.error} notice={action.notice}/>
  </article>;
}
