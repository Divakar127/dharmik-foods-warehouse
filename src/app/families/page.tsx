"use client";
import { useEffect, useMemo, useState, type FormEvent } from "react";
import { request } from "../../lib/api";
import { ImageUpload } from "../../components/image-upload";
import { ModePicker, ModeSettings, ScaleSettings, StorefrontPreview, varietiesFrom } from "../../components/family-display";
import { Field, Select } from "../../components/select";
import { useStoreUrl } from "../../components/app-shell";
import { categories, categoryGroups, type Product, type ProductPage } from "../../shared/catalog";
import { defaultDisplay, displayFor, familyFacetLabels, lensModes, type FamilyDisplay, type FamilyFacet, type FamilyLens, type ProductFamily } from "../../shared/families";
import "./families.css";
import "./family-display.css";

const blank = { slug: "", name: "", introduction: "", image_url: "", image_alt: "", category: categories[0], featured: false, sort_order: 0, status: "draft" as "draft" | "published", local_name: "", lens: "auto" as FamilyLens, display: defaultDisplay as FamilyDisplay, facets: ["brand", "origin"] as FamilyFacet[], version: 0 };
type Draft = typeof blank;
const categoryOptions = categoryGroups.flatMap(group => group.categories.map(category => ({ value: category.name, label: category.name, group: group.name })));
const statusOptions = [{ value: "draft", label: "Draft", description: "Hidden from the storefront directory" }, { value: "published", label: "Published", description: "Listed once it has published products" }];
const steps = [
  { id: "basics", label: "Basics", hint: "Name, story and photo" },
  { id: "display", label: "Store display", hint: "How varieties are compared" },
  { id: "scales", label: "Variety scales", hint: "Name the 1–5 levels" },
  { id: "publish", label: "Filters & publish", hint: "Visibility and order" },
] as const;
type Step = typeof steps[number]["id"];

export default function FamilyManager() {
  const storeUrl = useStoreUrl();
  const [items, setItems] = useState<ProductFamily[]>([]), [draft, setDraft] = useState<Draft>({ ...blank }), [saved, setSaved] = useState<string>(JSON.stringify(blank)), [selected, setSelected] = useState<string | null>(null);
  const [products, setProducts] = useState<Product[]>([]), [step, setStep] = useState<Step>("basics"), [query, setQuery] = useState("");
  const [busy, setBusy] = useState(false), [uploading, setUploading] = useState(false), [error, setError] = useState(""), [notice, setNotice] = useState("");
  const varieties = useMemo(() => varietiesFrom(products), [products]);
  const dirty = JSON.stringify(draft) !== saved;
  async function load() { const result = await request<{ items: ProductFamily[] }>("/api/warehouse/families"); setItems(result.items); return result.items; }
  useEffect(() => { load().then(list => { if (list[0]) edit(list[0], true); }).catch(reason => setError(reason.message)); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const warn = (event: BeforeUnloadEvent) => { if (dirty) event.preventDefault(); };
    window.addEventListener("beforeunload", warn); return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);
  function open(next: Draft, slug: string | null) { setDraft(next); setSaved(JSON.stringify(next)); setSelected(slug); setError(""); setStep("basics"); }
  function confirmLeave() { return !dirty || window.confirm("You have unsaved changes to this family. Discard them?"); }
  function edit(family: ProductFamily, force = false) {
    if (!force && selected !== family.slug && !confirmLeave()) return;
    setNotice(""); setProducts([]);
    open({ slug: family.slug, name: family.name, introduction: family.introduction, image_url: family.image_url, image_alt: family.image_alt, category: family.category, featured: family.featured, sort_order: family.sort_order, status: family.status, local_name: family.local_name || "", lens: family.lens || "auto", display: displayFor(family), facets: family.facets, version: family.version }, family.slug);
    request<ProductPage>(`/api/warehouse/products?family=${encodeURIComponent(family.slug)}&page_size=100`).then(page => setProducts(page.items)).catch(() => setProducts([]));
  }
  function create() { if (!confirmLeave()) return; setNotice(""); setProducts([]); open({ ...blank }, null); }
  async function save(event?: FormEvent) {
    event?.preventDefault(); if (uploading) return;
    setBusy(true); setError(""); setNotice("");
    try {
      const result = await request<{ version: number }>(`/api/warehouse/families${selected ? `/${selected}` : ""}`, { method: selected ? "PUT" : "POST", body: JSON.stringify(draft) });
      const next = { ...draft, version: result.version }, currentStep = step;
      await load(); open(next, next.slug); setStep(currentStep);
      setNotice(selected ? "Saved. The storefront shows these changes now." : `${draft.name} created. Next, add its varieties in Products.`);
    } catch (reason) { setError((reason as Error).message); } finally { setBusy(false); }
  }
  const set = <K extends keyof Draft>(key: K, value: Draft[K]) => setDraft(current => ({ ...current, [key]: value }));
  const index = steps.findIndex(item => item.id === step);
  const complete: Record<Step, boolean> = { basics: draft.name.length > 1 && draft.slug.length > 1 && draft.introduction.length >= 10, display: true, scales: !!(draft.display.primary.label && draft.display.secondary.label), publish: true };
  const visible = items.filter(family => `${family.name} ${family.local_name || ""}`.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase()));
  const mode = (family: ProductFamily) => lensModes.find(item => item.value === (family.lens || "auto"))?.label;

  return <main className="family-manager">
    <div className="page-head">
      <div><p className="eyebrow">CATALOG · PRODUCT FAMILIES</p><h1>Product families</h1><p>Group the varieties of one product, then choose how the storefront helps shoppers compare them.</p></div>
      <button type="button" className="primary" onClick={create}>+ New family</button>
    </div>
    <div className="family-workbench">
      <aside className="family-list" aria-label="Product families">
        <label className="family-list-search"><span className="sr-only">Find a family</span><input type="search" placeholder={`Search ${items.length} ${items.length === 1 ? "family" : "families"}`} value={query} onChange={event => setQuery(event.target.value)} /></label>
        {!items.length && <p className="family-list-empty">No families yet. Create one for a product you stock in several varieties, such as honey or horse gram.</p>}
        <ul>{visible.map(family => <li key={family.slug}><button type="button" className={`family-list-item${selected === family.slug ? " is-selected" : ""}`} onClick={() => edit(family)}>
          <span className="family-list-swatches" aria-hidden="true">{(family.swatches?.length ? family.swatches : ["#d9d3c7"]).slice(0, 5).map((colour, i) => <i key={i} style={{ background: colour }} />)}</span>
          <span className="family-list-text"><strong>{family.name}</strong><small>{family.variety_count} varieties · {mode(family)}</small></span>
          <em className={`family-status is-${family.status}`}>{family.status === "published" ? "Live" : "Draft"}</em>
        </button></li>)}</ul>
      </aside>

      <form onSubmit={save} className="family-editor" noValidate>
        <div className="family-editor-top">
          <div><h2>{selected ? draft.name || "Untitled family" : "New product family"}</h2><p>{selected ? `${varieties.length} varieties · ${products.length} pack SKUs` : "Fill in the steps, then create it."}</p></div>
          {selected && draft.status === "published" && <a className="secondary family-view-link" href={`${storeUrl}/families/${draft.slug}`} target="_blank" rel="noopener noreferrer">View live page ↗</a>}
        </div>
        <ol className="stepper" aria-label="Family setup steps">{steps.map((item, i) => <li key={item.id}><button type="button" className={`${step === item.id ? "is-current" : ""}${i < index ? " is-done" : ""}`} aria-current={step === item.id ? "step" : undefined} onClick={() => setStep(item.id)}>
          <span className="stepper-dot" aria-hidden="true">{i < index ? "✓" : i + 1}</span><span><strong>{item.label}</strong><small>{item.hint}</small></span>
        </button></li>)}</ol>

        <fieldset disabled={busy || uploading} className="family-step" key={step}>
          {step === "basics" && <>
            <div className="step-intro"><h3>Tell shoppers what this range is</h3><p>The name and story appear at the top of the family page.</p></div>
            <div className="form-grid">
              <label>Family name<input required minLength={2} maxLength={100} value={draft.name} placeholder="e.g. Horse gram" onChange={event => setDraft(current => ({ ...current, name: event.target.value, ...(!selected ? { slug: event.target.value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") } : {}) }))} /></label>
              <label>Local name (optional)<input value={draft.local_name} maxLength={100} placeholder="e.g. Kollu · கொள்ளு" onChange={event => set("local_name", event.target.value)} /></label>
              <Field label="Product category" hint={selected ? "Fixed after creation." : "Every variety in this family uses this category."}><Select label="Product category" value={draft.category} disabled={!!selected} onChange={category => set("category", category)} options={categoryOptions} searchable /></Field>
              <label>Web address<input required minLength={2} maxLength={80} pattern="[a-z0-9]+(-[a-z0-9]+)*" disabled={!!selected} value={draft.slug} onChange={event => set("slug", event.target.value)} /><small>/families/{draft.slug || "family-name"}{selected ? " · fixed after creation" : ""}</small></label>
              <label className="full">Range introduction<textarea required minLength={10} maxLength={1200} rows={4} value={draft.introduction} placeholder="Two or three sentences: what it is, and why you carry so many varieties." onChange={event => set("introduction", event.target.value)} /><small>{draft.introduction.length}/1200 · at least 10 characters</small></label>
            </div>
            <div className="image-step">
              {draft.image_url ? <img src={draft.image_url.startsWith("/") ? `${storeUrl}${draft.image_url}` : draft.image_url} alt="" /> : <span className="image-step-empty">No photo yet. The first published variety photo is used.</span>}
              <div>
                <ImageUpload disabled={busy} onBusyChange={setUploading} onUploaded={url => set("image_url", url)} />
                <details><summary>Use an image address instead</summary><div className="form-grid"><label className="full">Image URL<input maxLength={1000} value={draft.image_url} onChange={event => set("image_url", event.target.value)} /></label><label className="full">Image description<input maxLength={180} value={draft.image_alt} onChange={event => set("image_alt", event.target.value)} /></label></div></details>
              </div>
            </div>
          </>}
          {step === "display" && <>
            <div className="step-intro"><h3>Choose how shoppers compare varieties</h3><p>Every option works for any family. Each card checks whether this family’s varieties have the data it needs.</p></div>
            <ModePicker lens={draft.lens} display={draft.display} varieties={varieties} onLens={lens => set("lens", lens)} />
            <ModeSettings lens={draft.lens} display={draft.display} varieties={varieties} onDisplay={display => set("display", display)} />
          </>}
          {step === "scales" && <>
            <div className="step-intro"><h3>Name this family’s two 1–5 scales</h3><p>Each variety gets a level from 1 to 5 on each scale in the product editor. The names appear on variety cards, comparisons and the scale views.</p></div>
            <ScaleSettings display={draft.display} onDisplay={display => set("display", display)} />
          </>}
          {step === "publish" && <>
            <div className="step-intro"><h3>Filters and visibility</h3><p>Choose the filters shoppers can use on this family page, then publish.</p></div>
            <div className="facet-chips" role="group" aria-label="Filters for this range">{(Object.keys(familyFacetLabels) as FamilyFacet[]).map(facet => <label key={facet} className={draft.facets.includes(facet) ? "is-on" : undefined}><input type="checkbox" checked={draft.facets.includes(facet)} onChange={event => set("facets", event.target.checked ? [...draft.facets, facet] : draft.facets.filter(value => value !== facet))} />{familyFacetLabels[facet]}</label>)}</div>
            <div className="form-grid">
              <Field label="Family visibility" hint="Each product keeps its own visibility. Empty families stay hidden."><Select label="Family visibility" value={draft.status} onChange={status => set("status", status as Draft["status"])} options={statusOptions} /></Field>
              <label>Directory order<input type="number" min={0} max={10000} value={draft.sort_order} onChange={event => set("sort_order", Number(event.target.value))} /><small>Lower numbers appear first.</small></label>
              <label className="checkbox-field full"><input type="checkbox" checked={draft.featured} onChange={event => set("featured", event.target.checked)} />Feature this family on the homepage</label>
            </div>
          </>}
        </fieldset>

        {error && <p className="alert" role="alert">{error}</p>}
        {notice && <p className="success" role="status">{notice}</p>}
        <div className="family-editor-bar">
          <span className={`save-state${dirty ? " is-dirty" : ""}`} role="status">{dirty ? "Unsaved changes" : selected ? "All changes saved" : !complete.basics ? "Add a name and introduction to create" : "Ready to create"}</span>
          <div>
            {index > 0 && <button type="button" className="secondary" onClick={() => setStep(steps[index - 1].id)}>Back</button>}
            {index < steps.length - 1 && <button type="button" className="secondary" onClick={() => setStep(steps[index + 1].id)}>Next: {steps[index + 1].label}</button>}
            <button className="primary" disabled={busy || uploading || (!dirty && !!selected) || !complete.basics}>{busy ? "Saving…" : selected ? "Save changes" : "Create family"}</button>
          </div>
        </div>
      </form>

      <aside className="family-preview-pane" aria-label="Live storefront preview">
        <div className="family-preview-head"><span><i aria-hidden="true" />Live preview</span><small>Updates as you type</small></div>
        <StorefrontPreview name={draft.name} localName={draft.local_name} introduction={draft.introduction} image={draft.image_url} lens={draft.lens} display={draft.display} varieties={varieties} storeUrl={storeUrl} slug={draft.slug} />
      </aside>
    </div>
  </main>;
}
