"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { request } from "../lib/api";
import { Select } from "./select";
import { useStaffName } from "./vendor-hub";
import { categories } from "../shared/taxonomy";
import { businessTypes, sources, titleCase, type VendorDetail } from "../shared/vendors";

/** Add a supplier the team met at a market, trade fair, by phone or in the store. */
export function VendorNew() {
  const router = useRouter();
  const [by] = useStaffName();
  const [form, setForm] = useState({ business_name: "", brand_name: "", name: "", phone: "", email: "", business_type: "producer", city: "", state: "Tamil Nadu", gstin: "", fssai_number: "", categories: [] as string[], channels: ["online", "store"] as string[], product_summary: "", supply_capacity: "", catalog_url: "", source: "outreach", owner: "" });
  const [find, setFind] = useState(""), [busy, setBusy] = useState(false), [error, setError] = useState("");
  const set = (key: keyof typeof form, value: string | string[]) => setForm(f => ({ ...f, [key]: value }));
  const toggle = (key: "categories" | "channels", value: string) => setForm(f => ({ ...f, [key]: f[key].includes(value) ? f[key].filter(v => v !== value) : [...f[key], value] }));
  async function submit(e: FormEvent) {
    e.preventDefault(); setError(""); setBusy(true);
    try { const made = await request<VendorDetail>("/api/warehouse/vendors", { method: "POST", body: JSON.stringify({ ...form, owner: form.owner.trim() || by.trim(), by }) }); router.push(`/vendors/${made.id}`); }
    catch (err) { setError((err as Error).message); setBusy(false); }
  }
  const text = (key: keyof typeof form, label: string, props: Record<string, unknown> = {}) => <label>{label}<input value={form[key] as string} onChange={e => set(key, e.target.value)} {...props}/></label>;
  return <main className="vp vn">
    <header className="vh-head"><div><p className="eyebrow">PARTNERSHIPS</p><h1>Add a vendor</h1><p>For suppliers you meet in person, by phone or at a trade fair. They start in <strong>New</strong>; website applications arrive on their own.</p></div></header>
    <form onSubmit={submit} aria-busy={busy}>
      <section className="vp-section"><header><div><h2>Business</h2></div></header><div className="vp-grid">
        {text("business_name", "Business / trading name *", { required: true, minLength: 2, maxLength: 160 })}
        {text("brand_name", "Brand", { maxLength: 160 })}
        <div className="vp-field"><span>Business type</span><Select label="Business type" value={form.business_type} onChange={v => set("business_type", v)} options={businessTypes.map(t => ({ value: t, label: titleCase(t) }))}/></div>
        <div className="vp-field"><span>How you met them</span><Select label="Source" value={form.source} onChange={v => set("source", v)} options={sources}/></div>
        {text("city", "City", { maxLength: 100 })}
        {text("state", "State", { maxLength: 100 })}
        {text("gstin", "GSTIN", { maxLength: 20, placeholder: "15 characters, optional", style: { textTransform: "uppercase" } })}
        {text("fssai_number", "FSSAI number", { maxLength: 20, placeholder: "14 digits, optional", inputMode: "numeric" })}
      </div></section>
      <section className="vp-section"><header><div><h2>Contact</h2></div></header><div className="vp-grid">
        {text("name", "Contact person *", { required: true, minLength: 2, maxLength: 120 })}
        {text("phone", "Phone / WhatsApp *", { required: true, type: "tel", maxLength: 24, placeholder: "+91…" })}
        {text("email", "Email", { type: "email", maxLength: 254 })}
        {text("owner", "Owner on our team", { maxLength: 120, placeholder: by ? `Defaults to you (${by})` : "Who will handle this vendor" })}
      </div></section>
      <section className="vp-section"><header><div><h2>What they supply</h2></div></header>
        <div className="vp-field"><span>Categories</span><input type="search" placeholder="Find a category…" value={find} onChange={e => setFind(e.target.value)}/>
          <div className="vn-cats">{categories.filter(c => c.toLowerCase().includes(find.toLowerCase())).map(c => <button type="button" key={c} aria-pressed={form.categories.includes(c)} onClick={() => toggle("categories", c)}>{c}</button>)}</div></div>
        <fieldset className="vp-field vp-channels"><legend>Could sell through</legend>{[["online", "Online store"], ["store", "Physical store"]].map(([v, l]) => <label key={v} className="vp-check"><input type="checkbox" checked={form.channels.includes(v)} onChange={() => toggle("channels", v)}/>{l}</label>)}</fieldset>
        <div className="vp-grid">
          <label className="full">Products &amp; varieties<textarea rows={3} maxLength={3000} value={form.product_summary} placeholder="What they make, varieties, pack sizes, indicative prices" onChange={e => set("product_summary", e.target.value)}/></label>
          <label className="full">Supply capacity &amp; delivery<textarea rows={2} maxLength={1000} value={form.supply_capacity} placeholder="Quantities, lead time, areas they deliver to" onChange={e => set("supply_capacity", e.target.value)}/></label>
          {text("catalog_url", "Catalogue or website (https)", { type: "url", maxLength: 500, pattern: "https://.*" })}
        </div>
      </section>
      {error && <p className="alert" role="alert">{error}</p>}
      <div className="vp-savebar vn-actions"><Link className="secondary" href="/vendors">Cancel</Link><button className="primary" disabled={busy}>{busy ? "Adding…" : "Add vendor"}</button></div>
    </form>
  </main>;
}
