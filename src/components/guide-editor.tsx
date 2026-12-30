"use client";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { request } from "../lib/api";
import { needsSource, parts, stateLabels, type Guide, type GuideDetail, type GuidePart, type Point, type PointPart, type Recipe, type Video } from "../shared/product-guide";
import { useStoreUrl } from "./app-shell";
import { uploadImage } from "./image-upload";
import { Feedback, Pill, useAction, useResource, when } from "./ops-shared";
import { useStaffName } from "./vendor-hub";

const blank = { point: (): Point => ({ text: "", source: "", source_url: "" }), recipe: (): Recipe => ({ title: "", summary: "", minutes: null, serves: null, image_url: "", ingredients: [], steps: [] }), video: (): Video => ({ title: "", url: "", poster_url: "" }) };
const lines = (list: string[]) => list.map(line => line.trim()).filter(Boolean);

/** Leaves out rows nobody filled in, and names the first thing that would stop the guide being saved. */
function tidy(guide: Guide): { guide: Guide; part?: GuidePart; problem?: string } {
  const points = (list: Point[]) => list.filter(item => item.text.trim() || item.source.trim() || item.source_url.trim());
  const clean: Guide = { benefits: points(guide.benefits), effects: points(guide.effects), habits: points(guide.habits), usage: points(guide.usage), avoid: points(guide.avoid),
    recipes: guide.recipes.map(item => ({ ...item, ingredients: lines(item.ingredients), steps: lines(item.steps) })).filter(item => item.title.trim() || item.summary.trim() || item.image_url || item.ingredients.length || item.steps.length),
    videos: guide.videos.filter(item => item.title.trim() || item.url.trim()) };
  for (const part of parts) {
    const stop = (index: number, what: string) => ({ guide: clean, part: part.id, problem: `${part.label} ${index + 1}: ${what}` });
    if (part.id === "recipes") { for (const [index, item] of clean.recipes.entries()) if (item.title.trim().length < 2) return stop(index, "give the recipe a name."); }
    else if (part.id === "videos") { for (const [index, item] of clean.videos.entries()) { if (item.title.trim().length < 2) return stop(index, "give the video a title."); if (!/^https:\/\//.test(item.url.trim())) return stop(index, "paste the full link, starting with https://"); } }
    else for (const [index, item] of clean[part.id].entries()) { if (item.text.trim().length < 3) return stop(index, "write the text, or remove the row."); if (item.source_url.trim() && !/^https:\/\//.test(item.source_url.trim())) return stop(index, "the source link must start with https://"); }
  }
  return { guide: clean };
}

export function GuideEditor({ id }: { id: number }) {
  const { data, setData, error, loading, reload } = useResource<GuideDetail>(`/api/warehouse/guides/${id}`);
  if (error) return <main className="ops-page"><p className="alert" role="alert">{error} <button type="button" onClick={reload}>Try again</button></p></main>;
  if (loading || !data) return <main className="ops-page"><p className="empty" role="status">Loading the guide…</p></main>;
  return <Editor id={id} detail={data} onChange={setData} onReload={reload}/>;
}

function Editor({ id, detail, onChange, onReload }: { id: number; detail: GuideDetail; onChange: (detail: GuideDetail) => void; onReload: () => void }) {
  const [guide, setGuide] = useState(detail.guide), [part, setPart] = useState<GuidePart>(() => parts.find(item => detail.guide[item.id].length)?.id || "benefits");
  const [name, setName] = useStaffName(), [checked, setChecked] = useState(false), [uploading, setUploading] = useState(0);
  const action = useAction(), store = useStoreUrl(), { product } = detail;
  const dirty = useMemo(() => JSON.stringify(tidy(guide).guide) !== JSON.stringify(detail.guide), [guide, detail.guide]);
  const current = parts.find(item => item.id === part)!, signed = name.trim().length > 1, busy = action.busy || uploading > 0;

  useEffect(() => {
    if (!dirty) return;
    const leave = (event: BeforeUnloadEvent) => event.preventDefault();
    // Links inside the warehouse don't trigger the browser's own warning.
    const link = (event: MouseEvent) => { const target = (event.target as Element).closest?.("a[href]"); if (target && target.getAttribute("target") !== "_blank" && !window.confirm("Leave without saving this guide?")) { event.preventDefault(); event.stopPropagation(); } };
    window.addEventListener("beforeunload", leave); document.addEventListener("click", link, true);
    return () => { window.removeEventListener("beforeunload", leave); document.removeEventListener("click", link, true); };
  }, [dirty]);

  function take(next: GuideDetail) { onChange(next); setGuide(next.guide); setChecked(false); return next; }
  /** Saves what is on screen and returns the saved guide, so sending for review never leaves anything behind. */
  async function persist() {
    const ready = tidy(guide);
    if (ready.problem) { setPart(ready.part!); throw new Error(ready.problem); }
    return dirty || !detail.version ? take(await request<GuideDetail>(`/api/warehouse/guides/${id}`, { method: "PUT", body: JSON.stringify({ version: detail.version, guide: ready.guide }) })) : detail;
  }
  const step = (path: string, version: number, extra = {}) => request<GuideDetail>(`/api/warehouse/guides/${id}/${path}`, { method: "POST", body: JSON.stringify({ version, name: name.trim(), ...extra }) }).then(take);
  const save = () => action.run(persist, detail.state === "live" || detail.editing ? "Saved as a draft. The store keeps the approved guide until this one is approved." : "Draft saved.");
  const send = () => action.run(async () => { const saved = await persist(); if (saved.problems.length) throw new Error(saved.problems.join(" ")); return step("submit", saved.version); }, "Sent for review.");
  const move = (path: "approve" | "send-back" | "take-down", notice: string) => action.run(() => step(path, detail.version, path === "approve" ? { checked: true } : {}), notice);

  function setList<K extends GuidePart>(key: K, list: Guide[K]) { setGuide(now => ({ ...now, [key]: list })); }
  const list = guide[part] as (Point | Recipe | Video)[];
  const change = (index: number, value: Partial<Point & Recipe & Video>) => setGuide(now => ({ ...now, [part]: (now[part] as object[]).map((item, at) => at === index ? { ...item, ...value } : item) }));
  const remove = (index: number) => setList(part, list.filter((_, at) => at !== index) as Guide[GuidePart]);
  const shift = (index: number, by: number) => { const next = [...list]; [next[index], next[index + by]] = [next[index + by], next[index]]; setList(part, next as Guide[GuidePart]); };
  const add = () => setList(part, [...list, part === "recipes" ? blank.recipe() : part === "videos" ? blank.video() : blank.point()] as Guide[GuidePart]);
  // Photos finish after typing may have moved on, so they go to the part and row they were chosen for.
  async function photo(file: File | undefined, key: "recipes" | "videos", index: number) {
    if (!file) return;
    if (file.size > 8 * 1024 * 1024) { action.setError("Choose a photo no larger than 8 MB."); return; }
    setUploading(count => count + 1); action.setError("");
    try { const { url } = await uploadImage(file); setGuide(now => ({ ...now, [key]: (now[key] as object[]).map((item, at) => at === index ? { ...item, [key === "recipes" ? "image_url" : "poster_url"]: url } : item) } as Guide)); }
    catch (problem) { action.setError((problem as Error).message); }
    finally { setUploading(count => count - 1); }
  }
  const full = (src: string) => src.startsWith("/") ? `${store}${src}` : src;
  const picture = (key: "recipes" | "videos", index: number, src: string) => <div className="guide-photo">{src && <img src={full(src)} alt="" width={96} height={72}/>}<label className="guide-upload">{uploading ? "Uploading…" : src ? "Change photo" : key === "recipes" ? "Add a photo" : "Add a cover photo"}<input type="file" accept="image/jpeg,image/png,image/webp" disabled={busy} onChange={event => { void photo(event.target.files?.[0], key, index); event.target.value = ""; }}/></label>{src && <button type="button" onClick={() => change(index, key === "recipes" ? { image_url: "" } : { poster_url: "" })}>Remove photo</button>}</div>;
  const id_ = (index: number, field: string) => `guide-${part}-${index}-${field}`;

  return <main className="ops-page guide-page">
    <div className="guide-head">{product.image_url && <img src={full(product.image_url)} alt="" width={64} height={64}/>}<div><h1>{product.name}</h1><p>One guide for every pack size: {product.packs.join(", ")}</p></div><Pill map={stateLabels} value={detail.state}/></div>
    <Feedback error={action.error} notice={action.notice}/>
    <div className="guide-columns">
      <section className="catalog-panel guide-form" aria-label="Guide">
        <div className="guide-tabs" role="group" aria-label="Parts of the guide">{parts.map(item => <button key={item.id} type="button" aria-pressed={part === item.id} onClick={() => setPart(item.id)}>{item.label}{guide[item.id].length > 0 && <span>{guide[item.id].length}</span>}</button>)}</div>
        <fieldset disabled={action.busy}><legend className="sr-only">{current.label}</legend>
          <p className="guide-hint">{current.hint}</p>
          {list.length > 0 && <ol className="guide-items">{list.map((item, index) => <li key={index}>
            <div className="guide-item-top"><strong>{current.one[0].toUpperCase() + current.one.slice(1)} {index + 1}</strong><span><button type="button" disabled={!index} aria-label={`Move ${current.one} ${index + 1} up`} onClick={() => shift(index, -1)}>↑</button><button type="button" disabled={index === list.length - 1} aria-label={`Move ${current.one} ${index + 1} down`} onClick={() => shift(index, 1)}>↓</button><button type="button" disabled={uploading > 0} aria-label={`Remove ${current.one} ${index + 1}`} onClick={() => remove(index)}>Remove</button></span></div>
            {"ingredients" in item ? <>
              <label htmlFor={id_(index, "title")}>Name of the dish<input id={id_(index, "title")} type="text" maxLength={120} value={item.title} onChange={event => change(index, { title: event.target.value })}/></label>
              <label htmlFor={id_(index, "summary")}>One line about it<input id={id_(index, "summary")} type="text" maxLength={240} value={item.summary} onChange={event => change(index, { summary: event.target.value })}/></label>
              <div className="guide-pair"><label htmlFor={id_(index, "minutes")}>Minutes to make<input id={id_(index, "minutes")} type="number" min={1} max={2880} value={item.minutes ?? ""} onChange={event => change(index, { minutes: event.target.value ? Math.round(Number(event.target.value)) : null })}/></label><label htmlFor={id_(index, "serves")}>People it serves<input id={id_(index, "serves")} type="number" min={1} max={100} value={item.serves ?? ""} onChange={event => change(index, { serves: event.target.value ? Math.round(Number(event.target.value)) : null })}/></label></div>
              <div className="guide-pair"><label htmlFor={id_(index, "ingredients")}>Ingredients, one on each line<textarea id={id_(index, "ingredients")} rows={7} value={item.ingredients.join("\n")} onChange={event => change(index, { ingredients: event.target.value.split("\n") })}/></label><label htmlFor={id_(index, "steps")}>Steps, one on each line<textarea id={id_(index, "steps")} rows={7} value={item.steps.join("\n")} onChange={event => change(index, { steps: event.target.value.split("\n") })}/></label></div>
              {picture("recipes", index, item.image_url)}
            </> : "url" in item ? <>
              <label htmlFor={id_(index, "title")}>Title<input id={id_(index, "title")} type="text" maxLength={120} value={item.title} onChange={event => change(index, { title: event.target.value })}/></label>
              <label htmlFor={id_(index, "url")}>Link<input id={id_(index, "url")} type="url" maxLength={1000} placeholder="https://youtu.be/…" value={item.url} onChange={event => change(index, { url: event.target.value })}/></label>
              {picture("videos", index, item.poster_url)}
            </> : <>
              <label htmlFor={id_(index, "text")}>Text<textarea id={id_(index, "text")} rows={2} maxLength={400} placeholder={`For example: ${current.example}`} value={item.text} onChange={event => change(index, { text: event.target.value })}/></label>
              {(needsSource(part) || item.source || item.source_url) && <div className="guide-pair"><label htmlFor={id_(index, "source")}>Where this comes from<input id={id_(index, "source")} type="text" maxLength={200} placeholder="Study, book or official food table" value={item.source} onChange={event => change(index, { source: event.target.value })}/></label><label htmlFor={id_(index, "link")}><span>Link to it {/^https:\/\/\S+$/.test(item.source_url) && <a href={item.source_url} target="_blank" rel="noopener noreferrer">Open</a>}</span><input id={id_(index, "link")} type="url" maxLength={1000} placeholder="https://" value={item.source_url} onChange={event => change(index, { source_url: event.target.value })}/></label></div>}
            </>}
          </li>)}</ol>}
          {list.length < current.most ? <button type="button" className="secondary guide-add" onClick={add}>Add {list.length ? "another" : "a"} {current.one}</button> : <p className="guide-hint">That is the most this part can hold.</p>}
        </fieldset>
        <div className="guide-save"><span role="status">{uploading ? "Uploading a photo…" : dirty ? "Unsaved changes" : detail.version ? "All changes saved" : "Nothing written yet"}</span>{dirty && <button type="button" className="secondary" disabled={busy} onClick={() => { if (window.confirm("Throw away your unsaved changes?")) setGuide(detail.guide); }}>Discard</button>}<button type="button" className="primary" disabled={busy || !dirty} onClick={() => void save()}>Save draft</button></div>
      </section>

      <aside className="guide-side">
        <section className="catalog-panel" aria-labelledby="guide-next"><h2 id="guide-next">{detail.state === "review" ? "Review this guide" : "Put it on the store"}</h2>
          <p>{detail.state === "review" ? "Read every part, open each source and check it says what the guide says." : detail.state === "live" ? "Shoppers see this guide on the product page and in comparisons." : detail.editing ? "Shoppers still see the last approved version. Send these changes for review to replace it." : "Send the draft for review when it is ready. It goes on the store once it is approved."}</p>
          <label htmlFor="guide-name">Your name<input id="guide-name" type="text" autoComplete="name" maxLength={80} value={name} onChange={event => setName(event.target.value)}/></label>
          {detail.state === "review" ? <>
            <label className="guide-check"><input type="checkbox" checked={checked} onChange={event => setChecked(event.target.checked)}/><span>I have read it all and checked every source</span></label>
            <button type="button" className="primary" disabled={busy || dirty || !signed || !checked} onClick={() => void move("approve", "Approved. Shoppers can see it now.")}>Approve and put on the store</button>
            <button type="button" className="secondary" disabled={busy || dirty || !signed} onClick={() => void move("send-back", "Sent back for changes.")}>Send back for changes</button>
            {dirty && <p className="guide-hint">Save or discard your changes first. Saving turns the guide back into a draft.</p>}
          </> : (detail.state !== "live" || dirty) && <button type="button" className="primary" disabled={busy || !signed} onClick={() => void send()}>{dirty ? "Save and send for review" : "Send for review"}</button>}
          {detail.state !== "review" && !dirty && detail.version > 0 && detail.problems.length > 0 && <div className="guide-problems"><strong>To fix before review</strong><ul>{detail.problems.map(problem => <li key={problem}>{problem}</li>)}</ul></div>}
          {(detail.state === "live" || detail.editing) && <div className="guide-live"><a href={`${store}/products/${product.id}#guide`} target="_blank" rel="noopener noreferrer">See it on the store</a><button type="button" disabled={busy || dirty || !signed} onClick={() => { if (window.confirm("Take this guide off the store? The draft stays here.")) void move("take-down", "Taken off the store. The draft is still here."); }}>Take off the store</button></div>}
          {!signed && <p className="guide-hint">Enter your name to continue. It is kept with the guide’s history.</p>}
          {action.error.startsWith("Someone else changed") && <button type="button" className="secondary" onClick={() => { if (window.confirm("Reload their version? Your unsaved changes will be lost.")) { action.setError(""); onReload(); } }}>Reload the guide</button>}
        </section>
        {detail.history.length > 0 && <section className="catalog-panel" aria-labelledby="guide-history"><h2 id="guide-history">History</h2><ul className="guide-history">{detail.history.map(entry => <li key={entry.at + entry.action}><strong>{entry.action}</strong><small>{entry.name}, {when(entry.at)}</small></li>)}</ul></section>}
        <p><Link href="/guides">All product guides</Link></p>
      </aside>
    </div>
  </main>;
}
