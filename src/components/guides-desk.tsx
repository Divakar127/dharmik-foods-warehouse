"use client";
import Link from "next/link";
import { useState } from "react";
import { parts, stateLabels, type GuideRow, type GuideState } from "../shared/product-guide";
import { useStoreUrl } from "./app-shell";
import { Heading, Pill, day, useResource } from "./ops-shared";

const tabs: { id: GuideState | ""; label: string }[] = [{ id: "", label: "All" }, { id: "review", label: "To review" }, { id: "draft", label: "Drafts" }, { id: "none", label: "Not started" }, { id: "live", label: "On the store" }];
const plural = (count: number, one: string) => `${count} ${one}${count === 1 ? "" : "s"}`;

/** Every product once, whatever its pack sizes, with how far its guide has got. */
export function GuidesDesk() {
  const { data, error, loading, reload } = useResource<{ items: GuideRow[] }>("/api/warehouse/guides");
  const [tab, setTab] = useState<GuideState | "">(""), [query, setQuery] = useState(""), store = useStoreUrl();
  const items = data?.items || [], words = query.trim().toLowerCase();
  const shown = items.filter(item => (!tab || item.state === tab) && (!words || `${item.name} ${item.brand} ${item.range}`.toLowerCase().includes(words)));
  return <main className="ops-page">
    <Heading eyebrow="CATALOG" title="Product guides" text="Benefits, healthy habits, how to use each product, what to avoid, recipes and videos. Shoppers see a guide only after it is approved."/>
    <div className="ops-tabs" role="group" aria-label="Guide status">{tabs.map(item => <button key={item.id} type="button" aria-pressed={tab === item.id} onClick={() => setTab(item.id)}><span>{item.label}</span><strong>{data ? items.filter(row => !item.id || row.state === item.id).length : "–"}</strong></button>)}</div>
    <div className="ops-toolbar"><input type="search" aria-label="Find a product" placeholder="Find a product, brand or range" value={query} onChange={event => setQuery(event.target.value)}/></div>
    {error && <p className="alert" role="alert">{error} <button type="button" onClick={reload}>Try again</button></p>}
    {loading && !data ? <p className="empty" role="status">Loading products…</p> : shown.length ? <ul className="guide-rows">{shown.map(item => {
      const written = parts.filter(part => item.filled[part.id]);
      return <li key={item.id}><Link href={`/guides/${item.id}`}>
        {item.image_url ? <img src={item.image_url.startsWith("/") ? `${store}${item.image_url}` : item.image_url} alt="" width={52} height={52} loading="lazy"/> : <span className="guide-noimage" aria-hidden="true"/>}
        <span className="guide-row-name"><strong>{item.name}</strong><small>{[item.range, item.brand, item.status === "published" ? "" : "product not in the shop"].filter(Boolean).join(", ")}</small></span>
        <span className="guide-row-parts">{written.length ? written.map(part => plural(item.filled[part.id], part.one)).join(", ") : "Nothing written yet"}</span>
        <span className="guide-row-state"><Pill map={stateLabels} value={item.state}/>{item.editing ? <small>earlier version on the store</small> : item.updated_at && <small>{day(item.updated_at)}</small>}</span>
      </Link></li>;
    })}</ul> : data && <p className="empty">{words ? `No product matches “${query.trim()}”.` : "Nothing here."}</p>}
  </main>;
}
