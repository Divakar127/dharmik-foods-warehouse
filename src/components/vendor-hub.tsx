"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState, type DragEvent } from "react";
import { request } from "../lib/api";
import { Select } from "./select";
import { categories } from "../shared/taxonomy";
import {
  closedStages, daysSince, initials, pipelineStages, shortDate, stageLabel, staffNameKey,
  type VendorPage, type VendorStage, type VendorSummary,
} from "../shared/vendors";

const emptyPage: VendorPage = {
  items: [], total: 0, page: 1, page_size: 20, owners: [],
  counts: { new: 0, screening: 0, samples: 0, compliance: 0, terms: 0, active: 0, on_hold: 0, declined: 0, archived: 0 },
  kpis: { active: 0, in_pipeline: 0, new_this_week: 0, overdue: 0, waiting_on_vendor: 0, unassigned: 0, documents_expiring: 0, attention: 0, avg_days_to_decision: null },
};

export function useStaffName() {
  const [name, setName] = useState("");
  useEffect(() => { try { setName(localStorage.getItem(staffNameKey) || ""); } catch {} }, []);
  const save = useCallback((value: string) => { setName(value); try { localStorage.setItem(staffNameKey, value.trim()); } catch {} }, []);
  return [name, save] as const;
}

export function StagePill({ stage }: { stage: VendorStage }) {
  return <span className={`vh-stage vh-stage-${stage}`}>{stageLabel(stage)}</span>;
}

function FollowUp({ vendor }: { vendor: VendorSummary }) {
  if (!vendor.follow_up) return null;
  const tone = vendor.flags.overdue ? " is-overdue" : vendor.flags.due_today ? " is-today" : "";
  return <span className={`vh-follow${tone}`} title="Next follow-up">{vendor.flags.overdue ? "Overdue · " : vendor.flags.due_today ? "Today · " : ""}{shortDate(vendor.follow_up)}</span>;
}

function Signals({ vendor }: { vendor: VendorSummary }) {
  return <span className="vh-signals">
    {vendor.waiting_on_vendor && <span className="vh-signal is-waiting" title={vendor.waiting_note || "Waiting on the vendor"}>Waiting on vendor</span>}
    {vendor.flags.documents_expired > 0 ? <span className="vh-signal is-danger">Document expired</span> : vendor.flags.documents_expiring > 0 && <span className="vh-signal is-warn">Document expiring</span>}
    {vendor.flags.stale && <span className="vh-signal is-warn">Needs an owner</span>}
  </span>;
}

function Owner({ owner }: { owner: string }) {
  return owner ? <span className="vh-owner" title={`Owner: ${owner}`}><span aria-hidden="true">{initials(owner)}</span>{owner}</span> : <span className="vh-owner is-empty">Unassigned</span>;
}

export function VendorHub() {
  const router = useRouter();
  const [view, setView] = useState<"board" | "list">("board");
  const [data, setData] = useState(emptyPage), [loading, setLoading] = useState(true), [error, setError] = useState(""), [notice, setNotice] = useState("");
  const [query, setQuery] = useState(""), [search, setSearch] = useState(""), [owner, setOwner] = useState(""), [category, setCategory] = useState("");
  const [attention, setAttention] = useState(false), [stage, setStage] = useState(""), [sort, setSort] = useState("updated"), [page, setPage] = useState(1);
  const [revision, setRevision] = useState(0), [dragging, setDragging] = useState(""), [over, setOver] = useState("");
  const [by] = useStaffName();

  useEffect(() => { const saved = localStorage.getItem("dm_vendor_view"); if (saved === "list" || saved === "board") setView(saved); }, []);
  useEffect(() => { const timer = setTimeout(() => { setSearch(query.trim()); setPage(1); }, 250); return () => clearTimeout(timer); }, [query]);

  const params = useMemo(() => {
    const p = new URLSearchParams({ q: search, sort });
    if (owner) p.set("owner", owner);
    if (category) p.set("category", category);
    if (attention) p.set("attention", "true");
    if (view === "list" && stage) p.set("stage", stage);
    return p;
  }, [search, owner, category, attention, stage, sort, view]);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true); setError("");
    const p = new URLSearchParams(params);
    p.set("page", String(view === "board" ? 1 : page)); p.set("page_size", view === "board" ? "200" : "25");
    request<VendorPage>(`/api/warehouse/vendors?${p}`, { signal: controller.signal })
      .then(result => { if (!controller.signal.aborted) setData(result); })
      .catch(e => { if (!controller.signal.aborted) setError((e as Error).message); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [params, page, view, revision]);

  function switchView(next: "board" | "list") { setView(next); setPage(1); try { localStorage.setItem("dm_vendor_view", next); } catch {} }
  const filtered = !!(search || owner || category || attention || (view === "list" && stage));
  function clearFilters() { setQuery(""); setSearch(""); setOwner(""); setCategory(""); setAttention(false); setStage(""); setPage(1); }

  async function move(vendor: VendorSummary, to: VendorStage) {
    if (vendor.stage === to) return;
    if (to === "active" && !confirm(`Mark ${vendor.business_name} as an active partner?\n\nThis records the decision only. It does not contact them or publish products.`)) return;
    setNotice(""); setError("");
    setData(current => ({ ...current, items: current.items.map(item => item.id === vendor.id ? { ...item, stage: to } : item) }));
    try {
      await request(`/api/warehouse/vendors/${vendor.id}`, { method: "PATCH", body: JSON.stringify({ version: vendor.version, stage: to, by }) });
      setNotice(`${vendor.business_name} moved to ${stageLabel(to)}.`);
    } catch (e) { setError((e as Error).message); }
    setRevision(v => v + 1);
  }
  function onDrop(event: DragEvent, to: VendorStage) {
    event.preventDefault(); setOver("");
    const vendor = data.items.find(item => item.id === event.dataTransfer.getData("text/vendor"));
    if (vendor) void move(vendor, to);
  }

  const k = data.kpis;
  const ownerOptions = [{ value: "", label: "Everyone" }, { value: "__none__", label: "Unassigned" }, ...data.owners.map(name => ({ value: name, label: name }))];
  const exportHref = `/api/warehouse/vendors/export?${(() => { const p = new URLSearchParams(params); if (view === "board") p.delete("stage"); return p; })()}`;

  return <main className="vh">
    <header className="vh-head">
      <div><p className="eyebrow">PARTNERSHIPS</p><h1>Vendors &amp; suppliers</h1><p>From first introduction to an active partnership: screening, samples, compliance and terms in one place.</p></div>
      <div className="vh-head-actions">
        <a className="secondary" href={exportHref} download>Export CSV</a>
        <Link className="primary" href="/vendors/new">+ Add vendor</Link>
      </div>
    </header>

    <section className="vh-kpis" aria-label="Partnership overview">
      <button type="button" className="vh-kpi" aria-pressed={view === "list" && stage === "active"} onClick={() => { switchView("list"); setStage("active"); setAttention(false); }}><span>Active partners</span><strong>{k.active}</strong><small>Onboarded suppliers</small></button>
      <button type="button" className="vh-kpi" aria-pressed={view === "board" && !attention} onClick={() => { switchView("board"); setAttention(false); }}><span>In the pipeline</span><strong>{k.in_pipeline}</strong><small>{k.new_this_week} new this week</small></button>
      <button type="button" className={`vh-kpi${k.attention ? " is-alert" : ""}`} aria-pressed={attention} onClick={() => setAttention(value => !value)}><span>Needs attention</span><strong>{k.attention}</strong><small>{[k.overdue && `${k.overdue} overdue`, k.unassigned && `${k.unassigned} unassigned`, k.documents_expiring && `${k.documents_expiring} documents expiring`].filter(Boolean).join(" · ") || "All caught up"}</small></button>
      <div className="vh-kpi"><span>Waiting on vendors</span><strong>{k.waiting_on_vendor}</strong><small>Information or samples requested</small></div>
      <div className="vh-kpi"><span>Time to decision</span><strong>{k.avg_days_to_decision != null ? `${k.avg_days_to_decision} d` : "—"}</strong><small>Average, application to decision</small></div>
    </section>

    <div className="vh-toolbar">
      <label className="vh-search"><span className="sr-only">Search vendors</span><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg><input type="search" maxLength={120} placeholder="Search business, contact, GSTIN, FSSAI, reference…" value={query} onChange={e => setQuery(e.target.value)}/></label>
      <div className="vh-filter"><Select label="Owner" size="sm" value={owner} onChange={value => { setOwner(value); setPage(1); }} options={ownerOptions}/></div>
      <div className="vh-filter"><Select label="Category" size="sm" searchable value={category} onChange={value => { setCategory(value); setPage(1); }} options={[{ value: "", label: "All categories" }, ...categories.map(c => ({ value: c, label: c }))]}/></div>
      {view === "list" && <div className="vh-filter"><Select label="Stage" size="sm" value={stage} onChange={value => { setStage(value); setPage(1); }} options={[{ value: "", label: "All except archived" }, { value: "open", label: "Open (in progress)" }, ...pipelineStages.map(s => ({ value: s.value, label: s.label, group: "Pipeline" })), ...closedStages.map(s => ({ value: s.value, label: s.label, group: "Closed" }))]}/></div>}
      {view === "list" && <div className="vh-filter"><Select label="Sort" size="sm" value={sort} onChange={setSort} options={[{ value: "updated", label: "Recently updated" }, { value: "newest", label: "Newest first" }, { value: "follow_up", label: "Follow-up date" }, { value: "name", label: "Name A–Z" }]}/></div>}
      <label className="vh-toggle"><input type="checkbox" checked={attention} onChange={e => setAttention(e.target.checked)}/>Needs attention</label>
      {filtered && <button type="button" className="vh-clear" onClick={clearFilters}>Clear</button>}
      <div className="vh-view" role="group" aria-label="View">
        <button type="button" aria-pressed={view === "board"} onClick={() => switchView("board")}>Board</button>
        <button type="button" aria-pressed={view === "list"} onClick={() => switchView("list")}>List</button>
      </div>
    </div>

    {error && <p className="alert" role="alert">{error} <button type="button" onClick={() => setRevision(v => v + 1)}>Retry</button></p>}
    {notice && <p className="vh-notice" role="status">{notice}</p>}

    {view === "board" ? <section className="vh-board" aria-label="Vendor pipeline" aria-busy={loading}>
      {pipelineStages.map(column => {
        const items = data.items.filter(item => item.stage === column.value);
        return <div key={column.value} className={`vh-column${over === column.value ? " is-over" : ""}`}
          onDragOver={event => { if (dragging) { event.preventDefault(); setOver(column.value); } }}
          onDragLeave={() => setOver(value => value === column.value ? "" : value)}
          onDrop={event => onDrop(event, column.value)}>
          <header><span className={`vh-dot vh-dot-${column.value}`} aria-hidden="true"/><h2>{column.label}</h2><b>{items.length}</b></header>
          <p className="vh-column-goal">{column.goal}</p>
          <div className="vh-cards">
            {items.map(vendor => <article key={vendor.id} className={`vh-card${dragging === vendor.id ? " is-dragging" : ""}`} draggable
              onDragStart={event => { event.dataTransfer.setData("text/vendor", vendor.id); event.dataTransfer.effectAllowed = "move"; setDragging(vendor.id); }}
              onDragEnd={() => { setDragging(""); setOver(""); }}>
              <Link href={`/vendors/${vendor.id}`} className="vh-card-link">
                <strong>{vendor.business_name}</strong>
                <small>{[vendor.brand_name, vendor.city].filter(Boolean).join(" · ") || vendor.reference}</small>
              </Link>
              {vendor.categories.length > 0 && <span className="vh-tags">{vendor.categories.slice(0, 2).map(c => <i key={c}>{c}</i>)}{vendor.categories.length > 2 && <i>+{vendor.categories.length - 2}</i>}</span>}
              <Signals vendor={vendor}/>
              <footer>
                <Owner owner={vendor.owner}/>
                <span className="vh-card-meta">
                  {vendor.score != null && <span className="vh-score" title="Scorecard average">★ {vendor.score}</span>}
                  <FollowUp vendor={vendor}/>
                  <span className="vh-age" title="Days in this stage">{daysSince(vendor.stage_since || vendor.created_at)}d</span>
                </span>
              </footer>
            </article>)}
            {!loading && items.length === 0 && <p className="vh-empty-column">{dragging ? "Drop here" : "No vendors"}</p>}
          </div>
        </div>;
      })}
    </section> : <section className="vh-table-wrap" aria-label="Vendors" aria-busy={loading}>
      <table className="vh-table">
        <thead><tr><th>Vendor</th><th>Stage</th><th>Owner</th><th>Follow-up</th><th>Score</th><th>Checks</th><th>Updated</th></tr></thead>
        <tbody>{data.items.map(vendor => <tr key={vendor.id} onClick={() => router.push(`/vendors/${vendor.id}`)}>
          <td><Link href={`/vendors/${vendor.id}`} onClick={e => e.stopPropagation()}><strong>{vendor.business_name}</strong></Link><small>{vendor.reference} · {[vendor.city, vendor.state].filter(Boolean).join(", ")}</small><Signals vendor={vendor}/></td>
          <td><StagePill stage={vendor.stage}/></td>
          <td><Owner owner={vendor.owner}/></td>
          <td><FollowUp vendor={vendor}/>{!vendor.follow_up && <span className="vh-muted">—</span>}</td>
          <td>{vendor.score != null ? <span className="vh-score">★ {vendor.score}</span> : <span className="vh-muted">Not rated</span>}</td>
          <td><small className="vh-checks">Docs {vendor.documents_summary.verified}/{vendor.documents_summary.total} · Samples {vendor.samples_summary.passed}/{vendor.samples_summary.total}</small></td>
          <td><small>{shortDate(vendor.updated_at)}</small></td>
        </tr>)}</tbody>
      </table>
      {!loading && data.items.length === 0 && <div className="vh-empty"><h2>{filtered ? "No vendors match" : "No vendors yet"}</h2><p>{filtered ? "Try a different search or filter." : "Applications from the storefront appear here. You can also add suppliers you meet in person."}</p>{filtered ? <button type="button" className="secondary" onClick={clearFilters}>Clear filters</button> : <Link className="primary" href="/vendors/new">+ Add vendor</Link>}</div>}
      {data.total > data.page_size && <nav className="pagination" aria-label="Vendor pages"><span>{data.total} vendors</span><div><button disabled={page <= 1 || loading} onClick={() => setPage(v => v - 1)}>Previous</button><span>Page {page} of {Math.ceil(data.total / data.page_size)}</span><button disabled={loading || page * data.page_size >= data.total} onClick={() => setPage(v => v + 1)}>Next</button></div></nav>}
    </section>}
    {view === "board" && !loading && data.total === 0 && !filtered && <div className="vh-empty"><h2>Your supplier pipeline starts here</h2><p>Applications from the storefront’s “Become a vendor” page land in New. Add suppliers you meet at markets, fairs or in the store with “Add vendor”.</p></div>}
    {view === "board" && <p className="vh-hint">Drag a card to move it between stages. Closed vendors (on hold, declined, archived) are in the List view.</p>}
  </main>;
}
