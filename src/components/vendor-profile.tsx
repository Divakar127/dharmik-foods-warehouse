"use client";
import Link from "next/link";
import { useEffect, useMemo, useState, type FormEvent, type ReactNode } from "react";
import { request } from "../lib/api";
import { Select } from "./select";
import { StagePill, useStaffName } from "./vendor-hub";
import { isFoodCategory } from "../shared/taxonomy";
import {
  activityKinds, closedStages, dateTime, daysSince, documentKinds, documentLabel, newId, pipelineStages, scoreCriteria, shortDate,
  sourceLabel, stageLabel, templates, titleCase,
  type Sample, type Terms, type VendorDetail, type VendorDocument, type VendorStage,
} from "../shared/vendors";

type Patch = Record<string, unknown>;
type Tab = "overview" | "evaluation" | "compliance" | "terms" | "activity";
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
const plusDays = (days: number) => { const d = new Date(); d.setDate(d.getDate() + days); return d.toISOString().slice(0, 10); };

/** What has to be true before a vendor reasonably moves on from each stage. Guidance, not a hard block. */
function readiness(v: VendorDetail): { label: string; done: boolean }[] {
  const food = v.categories.some(isFoodCategory);
  const verified = (kind: string) => v.documents.some(d => d.kind === kind && d.verified && (!d.expires_on || d.expires_on >= new Date().toISOString().slice(0, 10)));
  switch (v.stage) {
    case "new": return [{ label: "Owner assigned", done: !!v.owner }, { label: "Application read and first contact made", done: v.activity.some(a => ["call", "email", "whatsapp", "meeting", "visit"].includes(a.kind)) }];
    case "screening": return [{ label: "Range fits our categories", done: v.categories.length > 0 }, { label: "Indicative pricing discussed", done: v.activity.some(a => a.kind !== "system") }, { label: "Follow-up scheduled or samples requested", done: !!v.follow_up || v.samples.length > 0 }];
    case "samples": return [{ label: "At least one sample received", done: v.samples.some(s => s.received_on) }, { label: "At least one sample passed", done: v.samples.some(s => s.result === "passed") }, { label: "Product quality scored", done: !!v.scores.quality }];
    case "compliance": return [...(food ? [{ label: "FSSAI licence verified and in date", done: verified("fssai") }] : []), { label: "GST registration verified", done: verified("gst") }, { label: "No expired documents", done: v.flags.documents_expired === 0 }];
    case "terms": return [{ label: "Payment terms agreed", done: !!v.terms.payment_terms }, { label: "Lead time recorded", done: v.terms.lead_time_days != null }, { label: "Selling channels approved", done: v.approved_channels.length > 0 }, { label: "Scorecard complete", done: scoreCriteria.every(c => !!v.scores[c.key]) }];
    default: return [];
  }
}

function Section({ title, hint, children, actions }: { title: string; hint?: string; children: ReactNode; actions?: ReactNode }) {
  return <section className="vp-section"><header><div><h2>{title}</h2>{hint && <p>{hint}</p>}</div>{actions}</header>{children}</section>;
}
function SaveBar({ dirty, saving, onReset }: { dirty: boolean; saving: boolean; onReset: () => void }) {
  return <div className="vp-savebar"><small>{dirty ? "Unsaved changes" : "All changes saved"}</small>{dirty && <button type="button" className="secondary" disabled={saving} onClick={onReset}>Discard</button>}<button className="primary" disabled={!dirty || saving}>{saving ? "Saving…" : "Save"}</button></div>;
}

export function VendorProfile({ id }: { id: string }) {
  const [vendor, setVendor] = useState<VendorDetail | null>(null), [loadError, setLoadError] = useState(""), [revision, setRevision] = useState(0);
  const [error, setError] = useState(""), [notice, setNotice] = useState(""), [saving, setSaving] = useState(false);
  const [tab, setTab] = useState<Tab>("overview"), [by, setBy] = useStaffName();
  const [decision, setDecision] = useState<"" | "declined" | "on_hold" | "archived" | "active">(""), [reason, setReason] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    setLoadError("");
    request<VendorDetail>(`/api/warehouse/vendors/${id}`, { signal: controller.signal }).then(setVendor).catch(e => { if (!controller.signal.aborted) setLoadError((e as Error).message); });
    return () => controller.abort();
  }, [id, revision]);
  useEffect(() => { const hash = location.hash.slice(1) as Tab; if (["overview", "evaluation", "compliance", "terms", "activity"].includes(hash)) setTab(hash); }, []);

  async function patch(body: Patch, message = "Saved.") {
    if (!vendor) return false;
    setSaving(true); setError(""); setNotice("");
    try { const saved = await request<VendorDetail>(`/api/warehouse/vendors/${vendor.id}`, { method: "PATCH", body: JSON.stringify({ version: vendor.version, by, ...body }) }); setVendor(saved); setNotice(message); return true; }
    catch (e) { setError((e as Error).message); return false; }
    finally { setSaving(false); }
  }
  async function log(kind: string, text: string) {
    if (!vendor) return false;
    try { const saved = await request<VendorDetail>(`/api/warehouse/vendors/${vendor.id}/activity`, { method: "POST", body: JSON.stringify({ kind, text, by }) }); setVendor(current => current ? { ...saved, version: saved.version } : saved); return true; }
    catch (e) { setError((e as Error).message); return false; }
  }

  if (loadError) return <main className="vp"><p className="alert" role="alert">{loadError} <button type="button" onClick={() => setRevision(v => v + 1)}>Retry</button></p><Link className="secondary" href="/vendors">Back to vendors</Link></main>;
  if (!vendor) return <main className="vp"><p className="vp-loading" role="status">Opening vendor…</p></main>;

  const index = pipelineStages.findIndex(s => s.value === vendor.stage);
  const closed = closedStages.some(s => s.value === vendor.stage);
  const next = index >= 0 && index < pipelineStages.length - 1 ? pipelineStages[index + 1] : null;
  const checks = readiness(vendor);
  const tabs: { id: Tab; label: string; badge?: string }[] = [
    { id: "overview", label: "Overview" },
    { id: "evaluation", label: "Evaluation", badge: vendor.score != null ? `★ ${vendor.score}` : undefined },
    { id: "compliance", label: "Compliance", badge: vendor.flags.documents_expired ? "Expired" : vendor.flags.documents_expiring ? "Expiring" : vendor.documents.length ? `${vendor.documents_summary.verified}/${vendor.documents.length}` : undefined },
    { id: "terms", label: "Terms" },
    { id: "activity", label: "Activity", badge: String(vendor.activity.length) },
  ];
  async function decide() {
    if (!decision) return;
    if ((decision === "declined") && !reason.trim()) { setError("Add a short reason for declining. It stays internal."); return; }
    if (await patch({ stage: decision, decision_reason: reason.trim() }, `Moved to ${stageLabel(decision)}.`)) { setDecision(""); setReason(""); }
  }

  return <main className="vp">
    <header className="vp-head">
      <div className="vp-title">
        <p className="vp-ref">{vendor.reference} · {sourceLabel(vendor.source)} · received {shortDate(vendor.created_at)}</p>
        <h1>{vendor.business_name}</h1>
        <p className="vp-sub">{[vendor.brand_name, titleCase(vendor.business_type), [vendor.city, vendor.state].filter(Boolean).join(", ")].filter(Boolean).join(" · ")}</p>
      </div>
      <ContactActions vendor={vendor} onLogged={log}/>
    </header>

    <nav className="vp-stepper" aria-label="Partnership stage">
      <ol>{pipelineStages.map((step, i) => {
        const state = closed ? "" : i < index ? " is-done" : i === index ? " is-current" : "";
        return <li key={step.value} className={state}><button type="button" disabled={saving || step.value === vendor.stage} title={step.goal}
          onClick={() => step.value === "active" ? setDecision("active") : void patch({ stage: step.value }, `Moved to ${step.label}.`)}>
          <span className="vp-step-dot" aria-hidden="true">{i < index && !closed ? "✓" : i + 1}</span><span>{step.label}</span></button></li>;
      })}</ol>
      {closed && <p className="vp-closed">This vendor is <StagePill stage={vendor.stage}/>{vendor.decision_reason && <> — {vendor.decision_reason}</>}</p>}
    </nav>

    {vendor.duplicates.length > 0 && <p className="vp-banner is-warn" role="note">Possible duplicate: the same email, phone or GSTIN is on {vendor.duplicates.map((d, i) => <span key={d.id}>{i > 0 && ", "}<Link href={`/vendors/${d.id}`}>{d.business_name} ({d.reference}, {stageLabel(d.stage)})</Link></span>)}.</p>}
    {vendor.waiting_on_vendor && <p className="vp-banner is-wait" role="note"><strong>Waiting on the vendor.</strong> {vendor.waiting_note || "Information or samples requested."} The applicant sees this when they check their status. <button type="button" disabled={saving} onClick={() => void patch({ waiting_on_vendor: false }, "Marked as received.")}>Mark as received</button></p>}
    {error && <p className="alert" role="alert">{error} {error.includes("changed by someone") && <button type="button" onClick={() => { setError(""); setRevision(v => v + 1); }}>Reload latest</button>}</p>}
    {notice && <p className="vh-notice" role="status">{notice}</p>}

    <div className="vp-layout">
      <div className="vp-main">
        <div className="vp-tabs" role="tablist" aria-label="Vendor sections">{tabs.map(t => <button key={t.id} type="button" role="tab" aria-selected={tab === t.id} onClick={() => { setTab(t.id); history.replaceState(null, "", `#${t.id}`); }}>{t.label}{t.badge && <b className={t.badge === "Expired" ? "is-danger" : t.badge === "Expiring" ? "is-warn" : ""}>{t.badge}</b>}</button>)}</div>
        {tab === "overview" && <Overview vendor={vendor} saving={saving} patch={patch}/>}
        {tab === "evaluation" && <Evaluation vendor={vendor} saving={saving} patch={patch}/>}
        {tab === "compliance" && <Compliance vendor={vendor} saving={saving} patch={patch}/>}
        {tab === "terms" && <TermsTab vendor={vendor} saving={saving} patch={patch}/>}
        {tab === "activity" && <ActivityTab vendor={vendor} log={log}/>}
      </div>

      <aside className="vp-side">
        {!closed && vendor.stage !== "active" && <section className="vp-card">
          <h2>Next step</h2>
          <p className="vp-goal">{pipelineStages[index]?.goal}</p>
          {checks.length > 0 && <ul className="vp-checks">{checks.map(c => <li key={c.label} className={c.done ? "is-done" : ""}><span aria-hidden="true">{c.done ? "✓" : ""}</span>{c.label}</li>)}</ul>}
          {next && <button type="button" className="primary vp-advance" disabled={saving} onClick={() => next.value === "active" ? setDecision("active") : void patch({ stage: next.value }, `Moved to ${next.label}.`)}>Move to {next.label} →</button>}
          {checks.some(c => !c.done) && next && <small className="vp-muted">You can still move on; open items stay visible here.</small>}
        </section>}

        {decision ? <section className="vp-card vp-decision">
          <h2>{decision === "active" ? "Approve as active partner" : decision === "declined" ? "Decline this vendor" : decision === "on_hold" ? "Put on hold" : "Archive"}</h2>
          <label>{decision === "declined" ? "Reason (internal) *" : "Note (internal, optional)"}<textarea rows={3} maxLength={1000} value={reason} onChange={e => setReason(e.target.value)} placeholder={decision === "active" ? "e.g. Strong range, FSSAI verified, Net 30 agreed" : decision === "declined" ? "e.g. Range overlaps existing suppliers" : ""}/></label>
          <small className="vp-muted">This records the decision. It does not message the vendor or publish products. Use “Message” above to tell them.</small>
          <div className="vp-row"><button type="button" className="secondary" onClick={() => { setDecision(""); setReason(""); }}>Cancel</button><button type="button" className={decision === "declined" ? "danger" : "primary"} disabled={saving} onClick={() => void decide()}>Confirm</button></div>
        </section> : <section className="vp-card vp-stage-actions">
          <h2>Stage</h2><p><StagePill stage={vendor.stage}/> for {daysSince(vendor.stage_since || vendor.created_at)} days</p>
          <div className="vp-row">
            {closed ? <button type="button" className="secondary" disabled={saving} onClick={() => void patch({ stage: "screening" }, "Reopened in Screening.")}>Reopen</button> : <>
              {vendor.stage !== "on_hold" && <button type="button" className="secondary" onClick={() => setDecision("on_hold")}>Put on hold</button>}
              <button type="button" className="secondary vp-danger" onClick={() => setDecision("declined")}>Decline</button>
            </>}
            {vendor.stage !== "archived" && <button type="button" className="secondary" onClick={() => setDecision("archived")}>Archive</button>}
          </div>
        </section>}

        <Ownership vendor={vendor} saving={saving} patch={patch}/>

        <section className="vp-card vp-me">
          <label>Your name<input value={by} maxLength={80} placeholder="Shown on your changes" onChange={e => setBy(e.target.value)}/></label>
          <small className="vp-muted">Saved on this device and recorded in the activity log.</small>
        </section>
      </aside>
    </div>
  </main>;
}

function ContactActions({ vendor, onLogged }: { vendor: VendorDetail; onLogged: (kind: string, text: string) => Promise<boolean> }) {
  const [template, setTemplate] = useState("");
  const chosen = templates.find(t => t.id === template);
  const phone = vendor.phone.replace(/\D/g, "");
  return <div className="vp-contact">
    <div className="vp-contact-quick">
      {vendor.phone && <a className="secondary" href={`tel:${vendor.phone}`} onClick={() => void onLogged("call", `Called ${vendor.name}`)}>Call</a>}
      {vendor.phone && <a className="secondary" href={`https://wa.me/${phone}`} target="_blank" rel="noopener noreferrer">WhatsApp</a>}
      {vendor.email && <a className="secondary" href={`mailto:${vendor.email}`}>Email</a>}
    </div>
    <div className="vp-template">
      <Select label="Message template" size="sm" value={template} onChange={setTemplate} placeholder="Message from a template…" options={templates.map(t => ({ value: t.id, label: t.label }))}/>
      {chosen && <span className="vp-template-send">
        {vendor.email && <a className="primary" href={`mailto:${vendor.email}?subject=${encodeURIComponent(chosen.subject)}&body=${encodeURIComponent(chosen.body(vendor))}`} onClick={() => { void onLogged("email", `Emailed: ${chosen.label}`); setTemplate(""); }}>Email it</a>}
        {phone && <a className="primary" href={`https://wa.me/${phone}?text=${encodeURIComponent(chosen.body(vendor))}`} target="_blank" rel="noopener noreferrer" onClick={() => { void onLogged("whatsapp", `WhatsApp: ${chosen.label}`); setTemplate(""); }}>WhatsApp it</a>}
      </span>}
    </div>
  </div>;
}

function Ownership({ vendor, saving, patch }: { vendor: VendorDetail; saving: boolean; patch: (b: Patch, m?: string) => Promise<boolean> }) {
  const initial = { owner: vendor.owner, follow_up: vendor.follow_up || "", waiting_on_vendor: vendor.waiting_on_vendor, waiting_note: vendor.waiting_note };
  const [draft, setDraft] = useState(initial);
  useEffect(() => { setDraft({ owner: vendor.owner, follow_up: vendor.follow_up || "", waiting_on_vendor: vendor.waiting_on_vendor, waiting_note: vendor.waiting_note }); }, [vendor.version, vendor.owner, vendor.follow_up, vendor.waiting_on_vendor, vendor.waiting_note]);
  const dirty = !same(draft, initial);
  function submit(e: FormEvent) { e.preventDefault(); void patch({ owner: draft.owner.trim(), follow_up: draft.follow_up || null, waiting_on_vendor: draft.waiting_on_vendor, waiting_note: draft.waiting_note.trim() }, "Ownership and follow-up saved."); }
  return <form className="vp-card" onSubmit={submit}>
    <h2>Ownership &amp; follow-up</h2>
    <label>Owner<input maxLength={120} value={draft.owner} placeholder="Team member handling this vendor" onChange={e => setDraft({ ...draft, owner: e.target.value })}/></label>
    <label>Next follow-up<input type="date" value={draft.follow_up} onChange={e => setDraft({ ...draft, follow_up: e.target.value })}/></label>
    <div className="vp-quick-dates">{[["Tomorrow", 1], ["In 3 days", 3], ["Next week", 7], ["In 2 weeks", 14]].map(([label, days]) => <button type="button" key={label} onClick={() => setDraft({ ...draft, follow_up: plusDays(days as number) })}>{label}</button>)}{draft.follow_up && <button type="button" onClick={() => setDraft({ ...draft, follow_up: "" })}>Clear</button>}</div>
    {vendor.flags.overdue && <small className="vp-overdue">Follow-up overdue since {shortDate(vendor.follow_up!)}</small>}
    <label className="vp-check"><input type="checkbox" checked={draft.waiting_on_vendor} onChange={e => setDraft({ ...draft, waiting_on_vendor: e.target.checked })}/>Waiting on the vendor</label>
    {draft.waiting_on_vendor && <label>What we asked for (the applicant sees this)<input maxLength={500} value={draft.waiting_note} placeholder="e.g. Please send your FSSAI licence and two samples" onChange={e => setDraft({ ...draft, waiting_note: e.target.value })}/></label>}
    {dirty && <div className="vp-row"><button type="button" className="secondary" onClick={() => setDraft(initial)}>Discard</button><button className="primary" disabled={saving}>Save</button></div>}
  </form>;
}

function Overview({ vendor, saving, patch }: { vendor: VendorDetail; saving: boolean; patch: (b: Patch, m?: string) => Promise<boolean> }) {
  const fields = ["business_name", "brand_name", "name", "email", "phone", "city", "state", "gstin", "fssai_number"] as const;
  const initial = Object.fromEntries(fields.map(key => [key, vendor[key] || ""])) as Record<typeof fields[number], string>;
  const [editing, setEditing] = useState(false), [draft, setDraft] = useState(initial);
  useEffect(() => { setDraft(Object.fromEntries(fields.map(key => [key, vendor[key] || ""])) as typeof initial); }, [vendor.version]); // eslint-disable-line react-hooks/exhaustive-deps
  const labels: Record<string, string> = { business_name: "Business name", brand_name: "Brand", name: "Contact person", email: "Email", phone: "Phone / WhatsApp", city: "City", state: "State", gstin: "GSTIN", fssai_number: "FSSAI number" };
  async function submit(e: FormEvent) { e.preventDefault(); const changed = Object.fromEntries(fields.filter(k => draft[k] !== initial[k]).map(k => [k, draft[k].trim()])); if (await patch(changed, "Details updated.")) setEditing(false); }
  return <>
    <Section title="What they supply" hint={vendor.source === "website" ? "From their application" : "Recorded by the team"}>
      <div className="vp-prose">
        <h3>Products &amp; varieties</h3><p>{vendor.product_summary || "Not recorded yet."}</p>
        <h3>Supply capacity &amp; delivery</h3><p>{vendor.supply_capacity || "Not recorded yet."}</p>
        {vendor.certifications && <><h3>Certifications they mentioned</h3><p>{vendor.certifications}</p></>}
        {vendor.catalog_url && <p><a className="vp-link" href={vendor.catalog_url} target="_blank" rel="noopener noreferrer">Open their catalogue ↗</a></p>}
      </div>
      <dl className="vp-facts">
        <div><dt>Categories</dt><dd>{vendor.categories.length ? <span className="vh-tags">{vendor.categories.map(c => <i key={c}>{c}</i>)}</span> : "—"}</dd></div>
        <div><dt>Wants to sell</dt><dd>{vendor.channels.map(c => c === "online" ? "Online store" : "Physical store").join(" & ") || "—"}</dd></div>
      </dl>
    </Section>
    <Section title="Business & contact" actions={!editing && <button type="button" className="secondary" onClick={() => setEditing(true)}>Edit</button>}>
      {editing ? <form className="vp-grid" onSubmit={submit}>
        {fields.map(key => <label key={key}>{labels[key]}<input value={draft[key]} maxLength={key === "email" ? 254 : 160} type={key === "email" ? "email" : "text"} onChange={e => setDraft({ ...draft, [key]: e.target.value })}/></label>)}
        <div className="vp-row full"><button type="button" className="secondary" onClick={() => { setDraft(initial); setEditing(false); }}>Cancel</button><button className="primary" disabled={saving || same(draft, initial)}>Save details</button></div>
      </form> : <dl className="vp-facts vp-facts-grid">
        {fields.map(key => <div key={key}><dt>{labels[key]}</dt><dd>{key === "email" && vendor.email ? <a href={`mailto:${vendor.email}`}>{vendor.email}</a> : key === "phone" && vendor.phone ? <a href={`tel:${vendor.phone}`}>{vendor.phone}</a> : vendor[key] || "—"}</dd></div>)}
        {vendor.consent_at && <div><dt>Consent</dt><dd>Given {shortDate(vendor.consent_at)}</dd></div>}
      </dl>}
    </Section>
  </>;
}

function Evaluation({ vendor, saving, patch }: { vendor: VendorDetail; saving: boolean; patch: (b: Patch, m?: string) => Promise<boolean> }) {
  const initialScores = Object.fromEntries(scoreCriteria.map(c => [c.key, vendor.scores[c.key] || 0]));
  const [scores, setScores] = useState(initialScores), [samples, setSamples] = useState<Sample[]>(vendor.samples);
  useEffect(() => { setScores(Object.fromEntries(scoreCriteria.map(c => [c.key, vendor.scores[c.key] || 0]))); setSamples(vendor.samples); }, [vendor.version]); // eslint-disable-line react-hooks/exhaustive-deps
  const rated = Object.values(scores).filter(Boolean);
  const average = rated.length ? (rated.reduce((a, b) => a + b, 0) / rated.length).toFixed(1) : null;
  const sampleDirty = !same(samples, vendor.samples);
  const setSample = (i: number, change: Partial<Sample>) => setSamples(list => list.map((s, j) => j === i ? { ...s, ...change } : s));
  return <>
    <form onSubmit={e => { e.preventDefault(); void patch({ scores }, "Scorecard saved."); }}>
      <Section title="Scorecard" hint="Rate 1–5 after samples and conversations. Leave at 0 if not assessed yet." actions={<span className="vp-average">{average ? <>★ {average}<small> / 5</small></> : <small>Not rated</small>}</span>}>
        <div className="vp-scores">{scoreCriteria.map(c => <div key={c.key} className="vp-score-row">
          <div><strong>{c.label}</strong><small>{c.hint}</small></div>
          <div className="vp-stars" role="radiogroup" aria-label={c.label}>{[1, 2, 3, 4, 5].map(n => <button type="button" key={n} role="radio" aria-checked={scores[c.key] === n} aria-label={`${n} of 5`} className={scores[c.key] >= n ? "is-on" : ""} onClick={() => setScores({ ...scores, [c.key]: scores[c.key] === n ? 0 : n })}>★</button>)}</div>
        </div>)}</div>
        <SaveBar dirty={!same(scores, initialScores)} saving={saving} onReset={() => setScores(initialScores)}/>
      </Section>
    </form>
    <form onSubmit={e => { e.preventDefault(); void patch({ samples: samples.filter(s => s.product.trim()) }, "Samples saved."); }}>
      <Section title="Samples & trials" hint="Track what was requested, what arrived and how it tested." actions={<button type="button" className="secondary" onClick={() => setSamples([...samples, { id: newId(), product: "", requested_on: new Date().toISOString().slice(0, 10), received_on: null, result: "pending", note: "" }])}>+ Add sample</button>}>
        {samples.length === 0 ? <p className="vp-empty">No samples yet. Add one when you request it.</p> : <div className="vp-rows">{samples.map((s, i) => <div key={s.id} className="vp-sample">
          <label className="vp-span2">Product<input required maxLength={160} value={s.product} placeholder="e.g. Wild forest honey, 250 g" onChange={e => setSample(i, { product: e.target.value })}/></label>
          <label>Requested<input type="date" value={s.requested_on || ""} onChange={e => setSample(i, { requested_on: e.target.value || null })}/></label>
          <label>Received<input type="date" value={s.received_on || ""} onChange={e => setSample(i, { received_on: e.target.value || null })}/></label>
          <div className="vp-field"><span>Result</span><Select label="Result" size="sm" value={s.result} onChange={value => setSample(i, { result: value as Sample["result"] })} options={[{ value: "pending", label: "Pending" }, { value: "passed", label: "Passed" }, { value: "failed", label: "Failed" }]}/></div>
          <label className="vp-span4">Tasting / test notes<input maxLength={500} value={s.note} placeholder="Taste, texture, packaging, shelf life left…" onChange={e => setSample(i, { note: e.target.value })}/></label>
          <button type="button" className="vp-remove" aria-label={`Remove sample ${s.product}`} onClick={() => setSamples(samples.filter((_, j) => j !== i))}>Remove</button>
        </div>)}</div>}
        <SaveBar dirty={sampleDirty} saving={saving} onReset={() => setSamples(vendor.samples)}/>
      </Section>
    </form>
  </>;
}

function documentState(d: VendorDocument) {
  if (d.expires_on) {
    const days = Math.ceil((new Date(`${d.expires_on}T00:00:00`).getTime() - Date.now()) / 86400000);
    if (days < 0) return { tone: "is-danger", label: `Expired ${shortDate(d.expires_on)}` };
    if (days <= 30) return { tone: "is-warn", label: `Expires in ${days} day${days === 1 ? "" : "s"}` };
  }
  return d.verified ? { tone: "is-ok", label: d.expires_on ? `Verified · valid to ${shortDate(d.expires_on)}` : "Verified" } : { tone: "", label: "Not verified" };
}

function Compliance({ vendor, saving, patch }: { vendor: VendorDetail; saving: boolean; patch: (b: Patch, m?: string) => Promise<boolean> }) {
  const [docs, setDocs] = useState<VendorDocument[]>(vendor.documents);
  useEffect(() => { setDocs(vendor.documents); }, [vendor.version]); // eslint-disable-line react-hooks/exhaustive-deps
  const food = vendor.categories.some(isFoodCategory);
  const missing = useMemo(() => [...(food ? ["fssai"] : []), "gst"].filter(kind => !docs.some(d => d.kind === kind)), [docs, food]);
  const setDoc = (i: number, change: Partial<VendorDocument>) => setDocs(list => list.map((d, j) => j === i ? { ...d, ...change } : d));
  const add = (kind: VendorDocument["kind"]) => setDocs([...docs, { id: newId(), kind, number: kind === "fssai" ? vendor.fssai_number : kind === "gst" ? vendor.gstin : "", expires_on: null, verified: false, note: "" }]);
  return <form onSubmit={e => { e.preventDefault(); void patch({ documents: docs }, "Compliance records saved."); }}>
    <Section title="Licences & certificates" hint="Record numbers and expiry dates, and tick Verified once you have checked them on the official portal. Keep the documents themselves in your company drive." actions={<Select label="Add document" size="sm" value="" placeholder="+ Add document" onChange={value => add(value as VendorDocument["kind"])} options={documentKinds.map(k => ({ value: k.value, label: k.label, description: k.hint }))}/>}>
      {missing.length > 0 && <p className="vp-banner is-warn">Still needed: {missing.map((kind, i) => <span key={kind}>{i > 0 && ", "}<button type="button" className="vp-inline" onClick={() => add(kind as VendorDocument["kind"])}>{documentLabel(kind)}</button></span>)}{food && " (FSSAI is required for food suppliers)"}.</p>}
      {docs.length === 0 ? <p className="vp-empty">No documents recorded yet.</p> : <div className="vp-rows">{docs.map((d, i) => {
        const state = documentState(d);
        return <div key={d.id} className="vp-doc">
          <div className="vp-doc-head"><strong>{documentLabel(d.kind)}</strong><span className={`vp-doc-state ${state.tone}`}>{state.label}</span></div>
          <label>Number<input maxLength={80} value={d.number} onChange={e => setDoc(i, { number: e.target.value })}/></label>
          <label>Valid until<input type="date" value={d.expires_on || ""} onChange={e => setDoc(i, { expires_on: e.target.value || null })}/></label>
          <label className="vp-check"><input type="checkbox" checked={d.verified} onChange={e => setDoc(i, { verified: e.target.checked })}/>Verified on the official portal</label>
          <label className="vp-span3">Note<input maxLength={500} value={d.note} placeholder="Where it is filed, who checked it…" onChange={e => setDoc(i, { note: e.target.value })}/></label>
          <button type="button" className="vp-remove" onClick={() => setDocs(docs.filter((_, j) => j !== i))}>Remove</button>
        </div>;
      })}</div>}
      <p className="vp-help">Check an FSSAI number on <a href="https://foscos.fssai.gov.in/" target="_blank" rel="noopener noreferrer">FoSCoS ↗</a> and a GSTIN on the <a href="https://services.gst.gov.in/services/searchtp" target="_blank" rel="noopener noreferrer">GST portal ↗</a>.</p>
      <SaveBar dirty={!same(docs, vendor.documents)} saving={saving} onReset={() => setDocs(vendor.documents)}/>
    </Section>
  </form>;
}

const paymentPresets = ["Advance", "On delivery", "Net 7", "Net 15", "Net 30", "Net 45"];
function TermsTab({ vendor, saving, patch }: { vendor: VendorDetail; saving: boolean; patch: (b: Patch, m?: string) => Promise<boolean> }) {
  const initial: Terms = { payment_terms: "", lead_time_days: null, moq: "", margin: "", delivery: "", notes: "", ...vendor.terms };
  const [terms, setTerms] = useState<Terms>(initial), [channels, setChannels] = useState(vendor.approved_channels);
  useEffect(() => { setTerms({ payment_terms: "", lead_time_days: null, moq: "", margin: "", delivery: "", notes: "", ...vendor.terms }); setChannels(vendor.approved_channels); }, [vendor.version]); // eslint-disable-line react-hooks/exhaustive-deps
  const dirty = !same(terms, initial) || !same(channels, vendor.approved_channels);
  const toggle = (c: "online" | "store") => setChannels(list => list.includes(c) ? list.filter(x => x !== c) : [...list, c]);
  return <form onSubmit={e => { e.preventDefault(); void patch({ terms, approved_channels: channels }, "Terms saved."); }}>
    <Section title="Commercial terms" hint="What you have agreed, so buying and accounts work from the same page.">
      <div className="vp-grid">
        <div className="vp-field"><span>Payment terms</span><div className="vp-presets">{paymentPresets.map(p => <button type="button" key={p} aria-pressed={terms.payment_terms === p} onClick={() => setTerms({ ...terms, payment_terms: terms.payment_terms === p ? "" : p })}>{p}</button>)}</div><input maxLength={80} value={terms.payment_terms} placeholder="Or type your own" onChange={e => setTerms({ ...terms, payment_terms: e.target.value })}/></div>
        <label>Lead time (days)<input type="number" min={0} max={365} value={terms.lead_time_days ?? ""} onChange={e => setTerms({ ...terms, lead_time_days: e.target.value === "" ? null : Math.max(0, Math.min(365, Number(e.target.value))) })}/></label>
        <label>Minimum order<input maxLength={120} value={terms.moq} placeholder="e.g. 50 units or ₹10,000" onChange={e => setTerms({ ...terms, moq: e.target.value })}/></label>
        <label>Margin / pricing<input maxLength={80} value={terms.margin} placeholder="e.g. 22% on MRP" onChange={e => setTerms({ ...terms, margin: e.target.value })}/></label>
        <div className="vp-field"><span>Delivery model</span><Select label="Delivery model" value={terms.delivery} onChange={value => setTerms({ ...terms, delivery: value as Terms["delivery"] })} placeholder="Choose…" options={[{ value: "", label: "Not decided" }, { value: "direct_store", label: "Direct to store", description: "Vendor delivers to our shop" }, { value: "warehouse", label: "To our warehouse" }, { value: "courier", label: "By courier / parcel" }]}/></div>
        <fieldset className="vp-field vp-channels"><legend>Approved to sell</legend>{(["online", "store"] as const).map(c => <label key={c} className="vp-check"><input type="checkbox" checked={channels.includes(c)} onChange={() => toggle(c)}/>{c === "online" ? "Online store" : "Physical store"}</label>)}</fieldset>
        <label className="full">Notes<textarea rows={3} maxLength={1000} value={terms.notes} placeholder="Returns, damages, promotions, price review dates…" onChange={e => setTerms({ ...terms, notes: e.target.value })}/></label>
      </div>
      <SaveBar dirty={dirty} saving={saving} onReset={() => { setTerms(initial); setChannels(vendor.approved_channels); }}/>
    </Section>
  </form>;
}

function ActivityTab({ vendor, log }: { vendor: VendorDetail; log: (kind: string, text: string) => Promise<boolean> }) {
  const [kind, setKind] = useState("note"), [text, setText] = useState(""), [busy, setBusy] = useState(false), [filter, setFilter] = useState("all");
  const entries = vendor.activity.filter(a => filter === "all" || (filter === "conversations" ? ["call", "email", "whatsapp", "meeting", "visit", "note"].includes(a.kind) : !["call", "email", "whatsapp", "meeting", "visit", "note"].includes(a.kind)));
  async function submit(e: FormEvent) { e.preventDefault(); if (!text.trim()) return; setBusy(true); if (await log(kind, text.trim())) setText(""); setBusy(false); }
  return <Section title="Activity" hint="Every conversation and decision, newest first." actions={<div className="vh-view" role="group" aria-label="Show">{[["all", "All"], ["conversations", "Conversations"], ["changes", "Changes"]].map(([value, label]) => <button key={value} type="button" aria-pressed={filter === value} onClick={() => setFilter(value)}>{label}</button>)}</div>}>
    <form className="vp-composer" onSubmit={submit}>
      <div className="vp-kinds" role="radiogroup" aria-label="Type">{activityKinds.map(k => <button type="button" key={k.value} role="radio" aria-checked={kind === k.value} onClick={() => setKind(k.value)}>{k.label}</button>)}</div>
      <textarea rows={3} maxLength={2000} value={text} placeholder={kind === "call" ? "What was discussed on the call?" : kind === "visit" ? "What did you see at their unit?" : "Add a note for the team…"} onChange={e => setText(e.target.value)}/>
      <div className="vp-row"><small className="vp-muted">Private to the team.</small><button className="primary" disabled={busy || !text.trim()}>{busy ? "Saving…" : "Add to log"}</button></div>
    </form>
    <ol className="vp-timeline">{entries.map(a => <li key={a.id} className={`vp-kind-${a.kind}`}>
      <span className="vp-tl-dot" aria-hidden="true"/>
      <div><p>{a.text}</p><small>{titleCase(a.kind === "follow_up" ? "follow-up" : a.kind)} · {dateTime(a.at)}{a.by && ` · ${a.by}`}</small></div>
    </li>)}</ol>
  </Section>;
}

export type { VendorStage };
