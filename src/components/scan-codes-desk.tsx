"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { request } from "../lib/api";
import { codeShape, fibreShelf, downloadPng, downloadSvg, familyItem, productItem, scanAddress, type ScanItem } from "../lib/scan-codes";
import type { ProductPage } from "../shared/catalog";
import type { ProductFamily } from "../shared/families";
import { useStoreUrl } from "./app-shell";
import { Heading, useResource } from "./ops-shared";

type Style = "stand" | "tags";
const styles: Record<Style, { label: string; hint: string; page: string; perPage: number; width: number; height: number }> = {
  stand: { label: "Table stand", hint: "One A5 sheet for each code. Stand it in an acrylic holder.", page: "148mm 210mm", perPage: 1, width: 148, height: 210 },
  tags: { label: "Shelf tags", hint: "Four on each A4 sheet, to cut out.", page: "210mm 297mm", perPage: 4, width: 210, height: 297 },
};
const rupees = (price: string) => `₹${Number(price).toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;
const same = (a: ScanItem, b: ScanItem) => a.code === b.code;

const DownloadIcon = () => <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 4v11m-5-5 5 5 5-5M5 20h14"/></svg>;

function Code({ address, label }: { address: string; label: string }) {
  const { size, path } = useMemo(() => codeShape(address), [address]);
  return <svg className="sk-code" viewBox={`0 0 ${size} ${size}`} shapeRendering="crispEdges" role="img" aria-label={`Scan code for ${label}`}><path fill="#fff" d={`M0 0h${size}v${size}H0z`}/><path fill="#061457" d={path}/></svg>;
}

/** One printed sheet. Sizes are in millimetres, so the preview and the paper always match. */
function Sheet({ style, items, store, prices }: { style: Style; items: ScanItem[]; store: string; prices: boolean }) {
  if (style === "stand") return <>{items.map(item => <article key={item.code} className="sk-sheet sk-stand">
    <div className="sk-photo">{item.image && <img src={item.image.startsWith("/") ? `${store}${item.image}` : item.image} alt=""/>}</div>
    <h3 className={item.title.length > 26 ? "is-long" : undefined}>{item.title}</h3>
    <div className="sk-row"><Code address={scanAddress(store, item.code)} label={item.title}/><div><strong>{item.call}</strong><span lang="ta">ஸ்கேன் செய்து பாருங்கள்</span>{prices && item.price && <em>{rupees(item.price)} <small>{item.pack}</small></em>}</div></div>
    <footer><img src="/brand/dharmik-foods-logo.png" alt="Dharmik Foods"/><span>No app needed</span></footer>
  </article>)}</>;
  return <article className="sk-sheet sk-tags">{items.map(item => <div key={item.code} className="sk-tag"><Code address={scanAddress(store, item.code)} label={item.title}/>
    <div><h3 className={item.title.length > 24 ? "is-long" : undefined}>{item.title}</h3>{item.note && <p>{item.note}</p>}<small>{item.call}</small></div>
    {prices && item.price && <strong>{rupees(item.price)}<small>{item.pack}</small></strong>}</div>)}</article>;
}

export function ScanCodesDesk() {
  const store = useStoreUrl().replace(/\/+$/, "");
  const families = useResource<{ items: ProductFamily[] }>("/api/warehouse/families");
  const [from, setFrom] = useState<"shelf" | "food">("shelf"), [query, setQuery] = useState(""), [search, setSearch] = useState("");
  const foods = useResource<ProductPage>(from === "food" ? `/api/warehouse/products?q=${encodeURIComponent(search)}&page_size=24` : null);
  const [chosen, setChosen] = useState<ScanItem[]>([]), [style, setStyle] = useState<Style>("stand"), [prices, setPrices] = useState(true), [shown, setShown] = useState(0);
  const [printing, setPrinting] = useState(false), [mounted, setMounted] = useState(false);
  const paper = useRef<HTMLDivElement>(null);
  useEffect(() => setMounted(true), []);
  useEffect(() => { const timer = setTimeout(() => setSearch(query.trim()), 300); return () => clearTimeout(timer); }, [query]);

  const shelves = [fibreShelf, ...(families.data?.items || []).filter(f => f.status === "published" && f.variety_count > 0).map(familyItem)];
  const toggle = (item: ScanItem) => setChosen(list => list.some(other => same(other, item)) ? list.filter(other => !same(other, item)) : [...list, item]);
  const edit = (code: string, change: Partial<ScanItem>) => setChosen(list => list.map(item => item.code === code ? { ...item, ...change } : item));
  const { perPage, page, width, height } = styles[style];
  const sheets = Array.from({ length: Math.ceil(chosen.length / perPage) }, (_, index) => chosen.slice(index * perPage, (index + 1) * perPage));
  const current = Math.min(shown, Math.max(0, sheets.length - 1));
  const local = /^https?:\/\/(localhost|127\.|\[::1\]|[^/]+\.(localhost|test))/i.test(store), temporary = /\.azurewebsites\.net$/i.test(store);

  async function print() {
    setPrinting(true);
    // Photos must be ready first, or the paper comes out with gaps.
    await Promise.race([Promise.all([...(paper.current?.querySelectorAll("img") || [])].map(image => image.decode().catch(() => {}))), new Promise(done => setTimeout(done, 8000))]);
    setPrinting(false);
    window.print();
  }

  async function downloadAll() {
    // One at a time with a short gap: browsers drop downloads that all start together.
    for (const item of chosen) { await downloadPng(scanAddress(store, item.code), item); await new Promise(done => setTimeout(done, 400)); }
  }

  const Pick = ({ item, disabled }: { item: ScanItem; disabled?: boolean }) => { const on = chosen.some(other => same(other, item)); return <li><button type="button" className="sk-pick" aria-pressed={on} disabled={disabled} onClick={() => toggle(item)}>
    {item.image ? <img src={item.image.startsWith("/") ? `${store}${item.image}` : item.image} alt="" loading="lazy"/> : <i aria-hidden="true"/>}<span><strong>{item.name}</strong><small>{disabled ? "Not published, so a code would not open it" : item.kind === "food" ? `${rupees(item.price)} for ${item.pack}` : item.note}</small></span><b aria-hidden="true">{on ? "✓" : "+"}</b></button><button type="button" className="sk-get" disabled={disabled} aria-label={`Download QR code for ${item.name}${item.pack ? `, ${item.pack}` : ""}`} title="Download QR code" onClick={() => void downloadPng(scanAddress(store, item.code), item)}><DownloadIcon/></button></li>; };

  return <main className="ops-page sk-page">
    <Heading eyebrow="SALES" title="Scan codes" text="Choose a shelf or a food, then download its QR code or print a ready-made sign. Visitors scan it with their phone camera and that page opens."/>
    {local ? <p className="ops-warning" role="alert">These codes open <strong>{store}</strong>, which only works on this computer. Make the codes you print from the live warehouse.</p>
      : temporary && <p className="ops-warning">These codes open <strong>{store}</strong>. If you plan to use your own website address, set it up before you print: a printed code keeps the address it was made with.</p>}
    <div className="sk-layout">
      <section className="catalog-panel sk-choose" aria-labelledby="sk-choose"><h2 id="sk-choose">What should the code open?</h2>
        <div className="sk-switch" role="group" aria-label="Kind of page"><button type="button" aria-pressed={from === "shelf"} onClick={() => setFrom("shelf")}>A shelf</button><button type="button" aria-pressed={from === "food"} onClick={() => setFrom("food")}>One food</button></div>
        {from === "shelf" ? <>{families.error && <p className="alert" role="alert">{families.error} <button onClick={families.reload}>Try again</button></p>}<ul>{shelves.map(item => <Pick key={item.code} item={item}/>)}</ul>{families.loading && <p className="ops-muted" role="status">Loading shelves…</p>}</>
          : <><input type="search" aria-label="Find a food" placeholder="Find a food" maxLength={120} value={query} onChange={event => setQuery(event.target.value)}/>
            {foods.error && <p className="alert" role="alert">{foods.error} <button onClick={foods.reload}>Try again</button></p>}
            <ul aria-busy={foods.loading}>{foods.data?.items.map(p => <Pick key={p.id} item={productItem(p)} disabled={p.status !== "published"}/>)}</ul>
            {!foods.data && foods.loading ? <p className="ops-muted" role="status">Loading foods…</p> : foods.data && (foods.data.items.length === 0 ? <p className="ops-muted">No food matches. Try another name.</p> : foods.data.total > foods.data.items.length && <p className="ops-muted">Showing {foods.data.items.length} of {foods.data.total}. Type a name to find the others.</p>)}</>}
      </section>

      <section className="sk-print" aria-labelledby="sk-print">
        <div className="sk-print-head"><h2 id="sk-print">{chosen.length ? `${chosen.length} ${chosen.length === 1 ? "code" : "codes"} to print` : "Your print"}</h2>
          <div className="sk-actions">{chosen.length > 1 && <button type="button" className="secondary" onClick={() => void downloadAll()}><DownloadIcon/>Download all {chosen.length} QR codes</button>}
          <button type="button" className="primary" disabled={!chosen.length || printing} onClick={() => void print()}>{printing ? "Getting photos ready…" : `Print ${sheets.length || ""} ${sheets.length === 1 ? "sheet" : "sheets"}`}</button></div></div>
        <div className="sk-options"><div className="sk-switch" role="group" aria-label="Print style">{(Object.keys(styles) as Style[]).map(key => <button type="button" key={key} aria-pressed={style === key} onClick={() => { setStyle(key); setShown(0); }}>{styles[key].label}</button>)}</div>
          <label className="sk-check"><input type="checkbox" checked={prices} onChange={event => setPrices(event.target.checked)}/>Show prices</label></div>
        <p className="ops-muted">{styles[style].hint}</p>
        {chosen.length ? <div className="sk-work">
          <div><div className="sk-preview" style={{ aspectRatio: `${width}/${height}`, ["--sheet" as string]: width }} aria-label="Preview"><Sheet style={style} items={sheets[current]} store={store} prices={prices}/></div>
            {sheets.length > 1 && <div className="sk-pages"><button type="button" className="secondary" disabled={!current} onClick={() => setShown(current - 1)}>Previous</button><span>Sheet {current + 1} of {sheets.length}</span><button type="button" className="secondary" disabled={current === sheets.length - 1} onClick={() => setShown(current + 1)}>Next</button></div>}</div>
          <ul className="sk-edit">{chosen.map((item, index) => { const address = scanAddress(store, item.code); return <li key={item.code}>
            <div className="sk-edit-head"><strong>{item.name}</strong><button type="button" onClick={() => toggle(item)} aria-label={`Remove ${item.name}`}>Remove</button></div>
            <label>Name on the sign<input maxLength={48} value={item.title} onFocus={() => setShown(Math.floor(index / perPage))} onChange={event => edit(item.code, { title: event.target.value })}/></label>
            {style === "tags" && <label>Line below the name<input maxLength={60} value={item.note} onFocus={() => setShown(Math.floor(index / perPage))} onChange={event => edit(item.code, { note: event.target.value })}/></label>}
            <label>Why scan it<input maxLength={60} value={item.call} onFocus={() => setShown(Math.floor(index / perPage))} onChange={event => edit(item.code, { call: event.target.value })}/></label>
            <div className="sk-download"><Code address={address} label={item.name}/><div><button type="button" className="secondary" onClick={() => void downloadPng(address, item)}><DownloadIcon/>Download QR code</button><div className="sk-links"><button type="button" onClick={() => downloadSvg(address, item)}>For a printing shop (SVG)</button><a href={address} target="_blank" rel="noopener noreferrer">Open the page</a></div></div></div>
          </li>; })}</ul></div>
          : <div className="sk-empty"><Code address={scanAddress(store, fibreShelf.code)} label="the “High in fibre, low in sugar” shelf"/><p>Pick a shelf or a food on the left. Its sign appears here, ready to print. To get only the QR code, use the download button beside its name.</p></div>}
      </section>
    </div>
    <p className="ops-muted sk-tip">Before the stall opens, print one sheet and scan it with an iPhone and an Android phone. Print at 100% size, on matt paper, and replace price tags when a price changes.</p>
    {mounted && createPortal(<div className="sk-paper" ref={paper} aria-hidden="true"><style>{`@page{size:${page};margin:0}`}</style>{sheets.map((items, index) => <Sheet key={index} style={style} items={items} store={store} prices={prices}/>)}</div>, document.body)}
  </main>;
}
