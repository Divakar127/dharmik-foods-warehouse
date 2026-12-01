"use client";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { WarehouseBrand } from "./brand";
import { request } from "../lib/api";
import { enquiryStatuses, enquiryTopics, type EnquiryDetail, type EnquiryPage, type EnquiryStatus } from "../shared/enquiries";

const empty: EnquiryPage = { items:[], total:0, page:1, page_size:20, counts:{new:0,in_progress:0,resolved:0,spam:0} };
const date = (value:string) => new Date(value.endsWith("Z") || /[+-]\d{2}:\d{2}$/.test(value) ? value : value+"Z").toLocaleString("en-IN", { dateStyle:"medium", timeStyle:"short" });
const label = (value:string) => enquiryStatuses.find(s=>s.value===value)?.label || value;
export function EnquiryInbox() {
  const [data,setData]=useState(empty), [query,setQuery]=useState(""), [search,setSearch]=useState("");
  const [filter,setFilter]=useState<EnquiryStatus|"">(""), [page,setPage]=useState(1), [revision,setRevision]=useState(0);
  const [selected,setSelected]=useState(""), [detail,setDetail]=useState<EnquiryDetail|null>(null);
  const [status,setStatus]=useState<EnquiryStatus>("new"), [notes,setNotes]=useState("");
  const [loading,setLoading]=useState(true), [reading,setReading]=useState(false), [saving,setSaving]=useState(false);
  const [error,setError]=useState(""), [detailError,setDetailError]=useState(""), [notice,setNotice]=useState("");
  const [detailRevision,setDetailRevision]=useState(0);
  const detailPanel=useRef<HTMLElement>(null), saveLock=useRef(false);
  const dirty=!!detail && (notes!==detail.notes || status!==detail.status);
  useEffect(()=>{const expired=()=>{setData(empty);setDetail(null);window.location.assign("/?next=/enquiries");};window.addEventListener("dm-session-expired",expired);return()=>window.removeEventListener("dm-session-expired",expired);},[]);
  useEffect(()=>{const timer=setTimeout(()=>{setSearch(query.trim());setPage(1);},300);return()=>clearTimeout(timer);},[query]);
  useEffect(()=>{
    const controller=new AbortController();setLoading(true);setError("");
    request<EnquiryPage>(`/api/warehouse/enquiries?q=${encodeURIComponent(search)}&status=${filter}&page=${page}`,{signal:controller.signal})
      .then(result=>{if(!controller.signal.aborted)setData(result);})
      .catch(e=>{if(!controller.signal.aborted)setError(e.message);})
      .finally(()=>{if(!controller.signal.aborted)setLoading(false);});
    return()=>controller.abort();
  },[search,filter,page,revision]);
  useEffect(()=>{
    if(!selected)return;
    const controller=new AbortController();setReading(true);setDetail(null);setDetailError("");setNotice("");
    request<EnquiryDetail>(`/api/warehouse/enquiries/${selected}`,{signal:controller.signal})
      .then(result=>{if(!controller.signal.aborted){setDetail(result);setNotes(result.notes);setStatus(result.status);}})
      .catch(e=>{if(!controller.signal.aborted)setDetailError(e.message);})
      .finally(()=>{if(!controller.signal.aborted)setReading(false);});
    return()=>controller.abort();
  },[selected,detailRevision]);
  useEffect(()=>{if(!dirty)return;const guard=(e:BeforeUnloadEvent)=>{e.preventDefault();};window.addEventListener("beforeunload",guard);return()=>window.removeEventListener("beforeunload",guard);},[dirty]);
  function open(id:string) {
    if(saving || id===selected)return;
    if(dirty && !window.confirm("Discard unsaved status and notes?"))return;
    setSelected(id);
    if(window.innerWidth<900)setTimeout(()=>detailPanel.current?.scrollIntoView({behavior:"smooth",block:"start"}),0);
  }
  async function save(event:FormEvent) {
    event.preventDefault();if(!detail || saveLock.current)return;
    saveLock.current=true;setSaving(true);setDetailError("");setNotice("");
    try {
      const result=await request<EnquiryDetail>(`/api/warehouse/enquiries/${detail.id}`,{method:"PUT",body:JSON.stringify({version:detail.version,status,notes})});
      setDetail(result);setNotes(result.notes);setStatus(result.status);setNotice("Changes saved. Internal notes are visible to warehouse staff only.");setRevision(r=>r+1);
    } catch(e) {setDetailError((e as Error).message);} finally {saveLock.current=false;setSaving(false);}
  }
  return <main className="enquiry-workspace"><header className="enquiry-header"><WarehouseBrand/><nav aria-label="Warehouse navigation"><a href="/">Catalog</a><a href="/pantry">Pantry</a><a href="/orders">Orders</a><a href="/enquiries" aria-current="page">Enquiries</a><a href="/customers">Customers</a></nav></header>
    <div className="enquiry-heading"><div><p className="eyebrow">CUSTOMER CARE</p><h1>Customer enquiries</h1><p>Messages from the storefront, ready for your team.</p></div><button className="secondary" disabled={loading} onClick={()=>setRevision(r=>r+1)}>Refresh inbox</button></div>
    <div className="enquiry-stats" aria-label="Enquiry status filters"><button aria-pressed={filter===""} onClick={()=>{setFilter("");setPage(1);}}><span>All enquiries</span><strong>{Object.values(data.counts).reduce((a,b)=>a+b,0)}</strong></button>{enquiryStatuses.map(s=><button key={s.value} aria-pressed={filter===s.value} onClick={()=>{setFilter(s.value);setPage(1);}}><span>{s.label}</span><strong>{data.counts[s.value]}</strong></button>)}</div>
    <div className="enquiry-toolbar"><label><span className="sr-only">Search enquiries</span><input type="search" maxLength={120} placeholder="Search name, reference, email or message…" value={query} onChange={e=>setQuery(e.target.value)}/></label><span>{data.total} {data.total===1?"enquiry":"enquiries"}{filter?` · ${label(filter)}`:""}</span></div>
    {error&&<p className="alert" role="alert">{error} <button onClick={()=>setRevision(r=>r+1)}>Try again</button></p>}
    <div className="enquiry-columns"><section className="enquiry-list" aria-label="Enquiries" aria-busy={loading}>
      {loading?<p className="enquiry-placeholder" role="status">Loading enquiries…</p>:data.items.length?data.items.map(item=><button className="enquiry-row" aria-pressed={selected===item.id} key={item.id} disabled={saving} onClick={()=>open(item.id)}><span className="enquiry-row-top"><small>{item.reference}</small><span className={`enquiry-status status-${item.status}`}>{label(item.status)}</span></span><strong>{item.subject}</strong><span>{item.name}</span><p>{item.message_preview}</p><time dateTime={item.created_at}>{date(item.created_at)}</time></button>):<div className="enquiry-placeholder"><h2>{search||filter?"No matching enquiries":"You’re all caught up"}</h2><p>{search||filter?"Try another search or status.":"Customer messages will appear here when the contact form is submitted."}</p>{(search||filter)&&<button className="secondary" onClick={()=>{setQuery("");setFilter("");setPage(1);}}>Clear filters</button>}</div>}
      <nav className="enquiry-pagination" aria-label="Enquiry pages"><button disabled={page<=1||loading} onClick={()=>setPage(p=>p-1)}>Previous</button><span>Page {page}</span><button disabled={page*data.page_size>=data.total||loading} onClick={()=>setPage(p=>p+1)}>Next</button></nav>
    </section><section ref={detailPanel} className="enquiry-detail" aria-label="Selected enquiry" aria-busy={reading}>
      {reading?<p className="enquiry-placeholder" role="status">Opening enquiry…</p>:detail?<><div className="enquiry-detail-top"><span className={`enquiry-status status-${detail.status}`}>{label(detail.status)}</span><span>{detail.reference}</span></div><h2>{detail.subject}</h2><p className="enquiry-received">Received {date(detail.created_at)}</p><dl className="enquiry-customer"><div><dt>Customer</dt><dd>{detail.name}</dd></div><div><dt>Email</dt><dd><a href={`mailto:${encodeURIComponent(detail.email)}`}>{detail.email}</a></dd></div>{detail.phone&&<div><dt>Phone</dt><dd><a href={`tel:${detail.phone}`}>{detail.phone}</a></dd></div>}<div><dt>Topic</dt><dd>{enquiryTopics.find(t=>t.value===detail.topic)?.label}</dd></div>{detail.order_reference&&<div><dt>Order reference</dt><dd>{detail.order_reference}</dd></div>}</dl><div className="enquiry-message"><h3>Customer message</h3><p>{detail.message}</p></div>
        <form className="enquiry-editor" onSubmit={save}><h3>Handle this enquiry</h3><label>Status<select value={status} disabled={saving} onChange={e=>setStatus(e.target.value as EnquiryStatus)}>{enquiryStatuses.map(s=><option key={s.value} value={s.value}>{s.label}</option>)}</select></label><label>Internal notes<textarea maxLength={4000} rows={5} disabled={saving} value={notes} placeholder="Record follow-ups, actions or resolution details…" onChange={e=>setNotes(e.target.value)}/><small>For warehouse staff only. Saving does not send a reply to the customer.</small></label>{detailError&&<p role="alert" className="alert">{detailError} <button type="button" disabled={saving} onClick={()=>{if(!dirty||window.confirm("Reload and discard unsaved changes?"))setDetailRevision(r=>r+1);}}>Reload enquiry</button></p>}{notice&&<p role="status" className="success">{notice}</p>}<div className="enquiry-save"><small>{dirty?"Unsaved changes":`Updated ${date(detail.updated_at)}`}</small><button className="primary" disabled={saving||!dirty}>{saving?"Saving…":"Save changes"}</button></div></form></>:detailError?<div className="enquiry-placeholder"><p role="alert">{detailError}</p><button className="secondary" onClick={()=>setDetailRevision(r=>r+1)}>Try again</button></div>:<div className="enquiry-placeholder enquiry-choose"><span aria-hidden="true">↗</span><h2>A conversation starts here</h2><p>Select an enquiry to see the customer’s message and manage the follow-up.</p></div>}
    </section></div>
  </main>;
}
