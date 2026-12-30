"use client";
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { request } from "../lib/api";
import { blank, bodyOf, isFood, problems, type Draft, type Key } from "../lib/product-draft";
import { collections, money, type Product } from "../shared/catalog";
import { displayFor, type ProductFamily } from "../shared/families";
import { categoryGroups } from "../shared/taxonomy";
import { LevelPicker } from "./level-picker";
import { labelCarePoints, labelGoodPoints, type ProductPoint } from "../shared/product-highlights";
import { PhotoTiles } from "./photo-tiles";
import { PointsEditor } from "./points-editor";
import { Select } from "./select";
import { ShopPreview } from "./shop-preview";

type Match = { product_id: number; name: string; brand: string; pack_size: string; price: string; stock: number; status: string; same_pack: boolean };
type Step = { title: string; intro: string; keys: Key[] };

const steps: Step[] = [
  { title: "Photo & name", intro: "What is it, and what does it look like?", keys: ["image_url", "gallery_images", "name", "category", "family_slug", "variety_name", "image_credit", "image_source", "sku"] },
  { title: "Size & price", intro: "How big is the pack, what does it cost and how many do you have?", keys: ["pack_size", "price", "compare_at_price", "stock", "show_discount", "badge_text", "badge_tone", "force_sold_out", "show_stock", "low_stock_threshold", "variant_group", "variant_label"] },
  { title: "About it", intro: "Tell customers why they will like it.", keys: ["description", "how_to_use", "taste_notes", "best_for", "flavour_level", "effort_level", "preparation", "variety_group", "brand", "swatch", "search_aliases", "collection", "sugar_smart"] },
  { title: "From the label", intro: "Copy these from the pack. Please don’t guess.", keys: ["ingredients", "allergens", "origin", "storage", "best_before", "protein_g", "fibre_g", "sugar_g", "nutrition_basis", "carbohydrate_g", "glycemic_index", "glycemic_source"] },
  { title: "Good & avoid", intro: "What is good about it, and who should be careful? These show with icons in the shop.", keys: ["good_points", "avoid_points", "auto_good_points"] },
  { title: "Finish", intro: "Check it, then choose if customers can see it.", keys: ["status", "location"] },
];
// Tap to add. Staff can change the words; nothing here is added by itself.
const goodPicks: ProductPoint[] = [{ icon: "protein", title: "High protein", detail: "" }, { icon: "fibre", title: "High fibre", detail: "" }, { icon: "pure", title: "No preservatives", detail: "" }, { icon: "sprout", title: "Sprouted", detail: "" }, { icon: "ready", title: "Ready to eat", detail: "" }];
const avoidPicks: ProductPoint[] = [{ icon: "baby", title: "Not for newborns", detail: "Do not give to babies below 12 months." }, { icon: "person", title: "Ask your doctor if pregnant", detail: "" }, { icon: "medicine", title: "Ask your doctor if on medicine", detail: "" }, { icon: "water", title: "Soak before eating", detail: "" }, { icon: "avoid", title: "Do not eat raw", detail: "" }];
const stepOf = (key: Key) => Math.max(0, steps.findIndex(step => step.keys.includes(key)));

export function ProductEditor({ product, start, families, onClose, onSaved, onOpen }: { product: Product | null; start: Draft; families: ProductFamily[]; onClose: () => void; onSaved: (notice: string) => void; onOpen: (product: Product) => void }) {
  const [draft, setDraft] = useState<Draft>(start);
  const [step, setStep] = useState(0), [active, setActive] = useState<Key | null>("image_url");
  const [busy, setBusy] = useState(false), [error, setError] = useState(""), [tried, setTried] = useState(false), [leaving, setLeaving] = useState(false);
  const [uploading, setUploading] = useState<string[]>([]), [matches, setMatches] = useState<Match[]>([]), [preview, setPreview] = useState(true);
  const dialog = useRef<HTMLDialogElement>(null), body = useRef<HTMLDivElement>(null), wanted = useRef<Key | null>("image_url");
  const [jump, setJump] = useState(0);
  // Names already compared with the catalogue, so staff are asked about a likely duplicate once.
  const compared = useRef(""), accepted = useRef("");
  const family = families.find(item => item.slug === draft.family_slug), display = displayFor(family), food = isFood(draft.category);
  const missing = problems(draft), last = step === steps.length - 1, blocked = busy || uploading.length > 0;
  const identity = [draft.name, draft.variety_name, draft.brand, draft.pack_size].join("|").toLocaleLowerCase();

  useEffect(() => { const element = dialog.current; if (element && !element.open) element.showModal(); }, []);
  useEffect(() => {
    const key = wanted.current;
    wanted.current = null;
    if (!key) { body.current?.scrollTo({ top: 0 }); return; }
    const field = document.getElementById(`pe-${key}`);
    if (!field) return;
    field.closest("details")?.setAttribute("open", "");
    field.scrollIntoView({ block: "center" });
    (field.matches("button") ? field : field.querySelector<HTMLElement>("input:not([hidden]),textarea,button"))?.focus({ preventScroll: true });
  }, [step, jump]);

  /** Opens the step holding a field, puts the cursor in it and lights up its spot on the shop page. */
  function go(key: Key) {
    // Some parts of the page are filled by another field, depending on the kind of product.
    if (draft.family_slug ? key === "category" : key === "variety_name") key = "family_slug";
    if (key === "collection" && !food) key = "category";
    if (key === "gallery_images" && !draft.image_url) key = "image_url";
    wanted.current = key; setJump(value => value + 1); setStep(stepOf(key)); setActive(key);
  }
  function open(next: number) { setError(""); wanted.current = next === steps.length - 1 || window.matchMedia("(pointer: coarse)").matches ? null : steps[next].keys[0]; setStep(next); setActive(steps[next].keys[0]); }

  const set = <K extends Key>(key: K, value: Draft[K]) => setDraft(current => {
    // In a range the kind is usually the product's own name, so it follows until someone changes it.
    if (key === "name" && current.family_slug && (!current.variety_name || current.variety_name === current.name)) return { ...current, name: String(value), variety_name: String(value).slice(0, 100) };
    return { ...current, [key]: value };
  });
  function setCategory(category: string) {
    setDraft(current => !isFood(category)
      ? { ...current, category, sugar_smart: false, glycemic_index: "", glycemic_source: "", carbohydrate_g: "", protein_g: "0", fibre_g: "0", sugar_g: "0", nutrition_basis: "Not applicable", collection: "General essentials" }
      : { ...current, category, collection: isFood(current.category) ? current.collection : collections[0], nutrition_basis: isFood(current.category) ? current.nutrition_basis : blank.nutrition_basis });
  }
  function setFamily(slug: string) {
    const chosen = families.find(item => item.slug === slug);
    if (chosen) setCategory(chosen.category);
    setDraft(current => ({ ...current, family_slug: slug, variety_name: slug ? current.name.slice(0, 100) : "", brand: "", preparation: "", taste_notes: "", best_for: "", variety_group: "", swatch: "", flavour_level: 0, effort_level: 0, variant_group: "", variant_label: "" }));
  }
  const setPhotos = (change: (photos: string[]) => string[]) => setDraft(current => {
    const [image_url = "", ...gallery_images] = change([current.image_url, ...current.gallery_images].filter(Boolean));
    return { ...current, image_url, gallery_images: gallery_images.slice(0, 6), ...(image_url !== current.image_url ? { image_credit: "", image_source: "" } : {}) };
  });

  /** Asks the server for products that look like this one. True when staff should look first. */
  async function looksFamiliar() {
    if (product || accepted.current === identity) return false;
    if (compared.current === identity) return matches.length > 0;
    const filler = { description: "Not written yet.", ingredients: "-", allergens: "-", storage: "-", origin: "-", price: "1" };
    const { items } = await request<{ items: Match[] }>("/api/warehouse/product-matches", { method: "POST", body: JSON.stringify({ ...blank, ...filler, name: draft.name, pack_size: draft.pack_size, category: draft.category, collection: draft.collection, nutrition_basis: draft.nutrition_basis || "-", family_slug: draft.family_slug, variety_name: draft.variety_name, brand: draft.brand, best_before: null, compare_at_price: null, carbohydrate_g: null, glycemic_index: null }) });
    compared.current = identity; setMatches(items);
    return items.length > 0;
  }
  async function next() {
    // Warn as soon as the name and pack are known, not after everything has been typed.
    if (step === 1 && !missing.some(item => ["name", "category", "variety_name", "pack_size"].includes(item.key))) {
      setBusy(true);
      try { if (await looksFamiliar()) { body.current?.scrollTo({ top: 0 }); return; } } catch { /* Saving checks again. */ } finally { setBusy(false); }
    }
    open(step + 1);
  }
  async function save() {
    if (blocked) return;
    setTried(true); setError("");
    if (missing.length) { setError(`${missing[0].text}.`); go(missing[0].key); return; }
    setBusy(true);
    try {
      if (await looksFamiliar()) { body.current?.scrollTo({ top: 0 }); return; }
      await request(`/api/warehouse/products${product ? `/${product.id}` : ""}`, { method: product ? "PUT" : "POST", body: JSON.stringify({ ...bodyOf(draft), ...(product ? { version: product.version } : {}) }) });
      onSaved(draft.status === "published" ? `${draft.name} is saved and in the shop.` : `${draft.name} is saved as a draft. Customers can’t see it yet.`);
    } catch (e) { setError((e as Error).message); } finally { setBusy(false); }
  }
  async function openExisting(id: number) { setBusy(true); setError(""); try { onOpen(await request<Product>(`/api/warehouse/products/${id}`)); } catch (e) { setError((e as Error).message); setBusy(false); } }
  function close() { if (busy) return; if (uploading.length || JSON.stringify(draft) !== JSON.stringify(start)) setLeaving(true); else onClose(); }
  function submit(event: FormEvent) { event.preventDefault(); if (blocked) return; if (last) void save(); else void next(); }

  /* ---- Building blocks: every field carries its key, which links it to the preview. ---- */
  const problem = (key: Key) => tried ? missing.find(item => item.key === key)?.text : undefined;
  const box = (key: Key, label: string, control: ReactNode, { hint, optional = false }: { hint?: ReactNode; optional?: boolean } = {}) => <div id={`pe-${key}`} data-key={key} className={`pe-field${active === key || (key === "image_url" && active === "gallery_images") ? " is-on" : ""}${problem(key) ? " is-wrong" : ""}`}>
    <span className="pe-label" id={`pe-${key}-label`}>{label}{optional && <em>Optional</em>}</span>{control}
    {problem(key) ? <small className="pe-problem" role="alert">{problem(key)}</small> : hint && <small>{hint}</small>}
  </div>;
  type Options = { hint?: ReactNode; optional?: boolean; max: number; example?: string; lines?: number; picks?: string[]; join?: boolean };
  const text = (key: Key, label: string, { max, example, lines, picks, join, ...rest }: Options) => {
    const value = String(draft[key] ?? ""), change = (now: string) => set(key, now as never);
    const shared = { value, maxLength: max, placeholder: example, "aria-labelledby": `pe-${key}-label` };
    return box(key, label, <>{lines ? <textarea {...shared} rows={lines} onChange={event => change(event.target.value)} /> : <input type="text" {...shared} onChange={event => change(event.target.value)} />}
      {picks && <div className="pe-picks">{picks.map(pick => { const chosen = join ? value.split(/,\s*/).includes(pick) : value === pick; return <button type="button" key={pick} aria-pressed={chosen} onClick={() => change(join ? (chosen ? value.split(/,\s*/).filter(part => part !== pick) : [...value.split(/,\s*/).filter(Boolean), pick]).join(", ").slice(0, max) : chosen ? "" : pick)}>{pick}</button>; })}</div>}</>, rest);
  };
  const number = (key: Key, label: string, { unit, step: by = "0.01", ...rest }: { unit?: string; step?: string; hint?: ReactNode; optional?: boolean } = {}) => box(key, label, <span className={`pe-number${unit === "₹" ? " is-money" : ""}`}>{unit && <i aria-hidden="true">{unit}</i>}<input type="number" inputMode={by === "1" ? "numeric" : "decimal"} min="0" step={by} aria-labelledby={`pe-${key}-label`} value={String(draft[key] ?? "")}
    onWheel={event => event.currentTarget.blur()} onFocus={event => { if (event.target.value === "0") event.target.select(); }} onChange={event => set(key, (["stock", "low_stock_threshold", "glycemic_index"].includes(key) && event.target.value !== "" ? Number(event.target.value) : event.target.value) as never)} /></span>, rest);
  const tick = (key: "auto_good_points" | "show_discount" | "show_stock" | "force_sold_out" | "sugar_smart", label: string, hint?: string) => <div id={`pe-${key}`} data-key={key} className={`pe-field pe-tick${active === key ? " is-on" : ""}`}><label><input type="checkbox" checked={draft[key]} disabled={key === "sugar_smart" && !food} onChange={event => set(key, event.target.checked)} /><span>{label}{hint && <small>{hint}</small>}</span></label></div>;
  const more = (children: ReactNode) => <details className="pe-more"><summary>More options <span>You can skip these</span></summary><div>{children}</div></details>;
  const save_ = Number(draft.compare_at_price) > Number(draft.price) && Number(draft.price) > 0 ? Math.round((1 - Number(draft.price) / Number(draft.compare_at_price)) * 100) : 0;

  const screens: ReactNode[] = [
    <>
      {box("image_url", "Photos", <PhotoTiles photos={[draft.image_url, ...draft.gallery_images].filter(Boolean)} onChange={setPhotos} onUploading={setUploading} disabled={busy} />, { hint: "The first photo is shown in the shop list. A clear photo of the pack on a plain background works best." })}
      {text("name", "Product name", { max: 120, example: "Groundnut Oil", hint: "The name on the pack. Leave the size out; it comes next." })}
      {box("family_slug", "Is it part of a range?", <Select label="Range" value={draft.family_slug} onChange={setFamily} options={[{ value: "", label: "No, it stands on its own" }, ...families.map(item => ({ value: item.slug, label: item.name, description: `${item.variety_count} kinds`, swatch: item.swatches?.[0] }))]} searchable={families.length > 8} />, { hint: "A range groups kinds of the same thing, such as all your oils." })}
      {draft.family_slug ? text("variety_name", "Which kind is it?", { max: 100, example: "Groundnut Oil", hint: `Its short name inside ${family?.name || "the range"}. Use the same one for every size.` })
        : box("category", "Where in the shop?", <Select label="Category" placeholder="Tap to choose" value={draft.category} onChange={setCategory} options={categoryGroups.flatMap(group => group.categories.map(item => ({ value: item.name, label: item.name, group: group.name })))} searchable />)}
      {more(<>{text("image_credit", "Photo credit", { max: 500, optional: true, hint: "Only if someone else took the photo." })}{text("image_source", "Photo web page", { max: 1000, optional: true, example: "https://" })}
        {box("sku", "Product number", <output>{draft.sku || "Given automatically when you save"}</output>)}</>)}
    </>,
    <>
      {text("pack_size", "Pack size", { max: 60, example: "500 g", picks: ["100 g", "250 g", "500 g", "1 kg", "250 ml", "500 ml", "1 l"] })}
      <div className="pe-pair">{number("price", "Selling price", { unit: "₹", hint: "What the customer pays, tax included." })}
        {number("compare_at_price", "Old price", { unit: "₹", optional: true, hint: save_ ? `Shown crossed out. Customers save ${save_}%.` : "Shown crossed out, for offers." })}</div>
      {number("stock", "How many do you have?", { unit: "packs", step: "1", hint: Number(draft.stock) > 0 ? "Goes down by itself as orders come in." : "With 0, the shop shows Sold out." })}
      {more(<>{text("badge_text", "Badge on the photo", { max: 32, optional: true, example: "Best seller", picks: ["Best seller", "New", "Limited"] })}
        {box("badge_tone", "Badge colour", <Select label="Badge colour" value={draft.badge_tone} onChange={value => set("badge_tone", value as Draft["badge_tone"])} options={[{ value: "navy", label: "Blue", swatch: "#1f3b7a" }, { value: "green", label: "Green", swatch: "#2f6b45" }, { value: "amber", label: "Amber", swatch: "#b7791f" }]} />)}
        {tick("show_discount", "Show “% off” on offers")}{tick("show_stock", "Show “Only a few left” when stock is low")}
        {number("low_stock_threshold", "Few left means", { unit: "packs or fewer", step: "1" })}{tick("force_sold_out", "Stop selling for now", "Shows Sold out but keeps your stock number.")}
        {!draft.family_slug && <div className="pe-pair">{box("variant_group", "Join with other sizes", <input type="text" maxLength={80} aria-labelledby="pe-variant_group-label" placeholder="organic-honey" value={draft.variant_group} onChange={event => set("variant_group", event.target.value.toLowerCase().replace(/[^a-z0-9_-]+/g, "-").replace(/^-+/, ""))} />, { optional: true, hint: "Give the same word to products that should show as one." })}{text("variant_label", "Name of this option", { max: 60, optional: true, example: "250 g" })}</div>}</>)}
    </>,
    <>
      {text("description", "Description", { max: 3000, lines: 4, example: "Cold pressed from groundnuts. Nutty taste, good for everyday frying.", hint: "Two or three lines: what it is and how it tastes." })}
      {text("how_to_use", food ? "How to use it" : "How to use and care for it", { max: 1000, lines: 3, optional: true, example: food ? "Soak for 20 minutes, then add to drinks or salads." : "Wash and dry before first use.", hint: "Shown on its own line in the shop." })}
      {draft.family_slug && <>
        {text("taste_notes", "Taste in one line", { max: 160, optional: true, example: "Nutty, for everyday frying." })}
        {text("best_for", "Best for", { max: 160, optional: true, example: "Frying, sweets", hint: "Put a comma between each use." })}
        <div className="pe-pair">{box("flavour_level", display.primary.label, <LevelPicker {...display.primary} value={draft.flavour_level} onChange={value => set("flavour_level", value)} />, { optional: true })}{box("effort_level", display.secondary.label, <LevelPicker {...display.secondary} value={draft.effort_level} onChange={value => set("effort_level", value)} />, { optional: true })}</div>
        <div className="pe-pair">{text("preparation", "How it is made", { max: 100, optional: true, example: "Cold-pressed", picks: family?.facet_options.preparation?.slice(0, 4) })}{text("variety_group", "Type", { max: 60, optional: true, example: "Seed oils", picks: family?.groups?.slice(0, 4) })}</div>
        <div className="pe-pair">{text("brand", "Brand", { max: 100, optional: true, example: "Dharmik", picks: family?.facet_options.brand?.slice(0, 3) })}
          {box("swatch", "Colour of the product", <span className="pe-colour"><input type="color" aria-labelledby="pe-swatch-label" value={draft.swatch || "#c9b99a"} onChange={event => set("swatch", event.target.value)} />{draft.swatch ? <button type="button" onClick={() => set("swatch", "")}>Remove colour</button> : <span>Tap to choose</span>}</span>, { optional: true, hint: "The small dot next to its name." })}</div>
      </>}
      {box("search_aliases", "Other names people search for", <input type="text" aria-labelledby="pe-search_aliases-label" placeholder="கடலை எண்ணெய், kadalai ennai" value={draft.search_aliases.join(",")} onChange={event => set("search_aliases", event.target.value ? event.target.value.split(",").slice(0, 30) : [])} />, { optional: true, hint: "Tamil and local names. Put a comma between each." })}
      {food && more(<>{box("collection", "Shop section", <Select label="Shop section" value={draft.collection} onChange={value => set("collection", value)} options={collections.filter(item => item !== "General essentials").map(item => ({ value: item, label: item }))} />)}
        {tick("sugar_smart", "Show in “High in fibre, low in sugar”", "Only if the pack shows at least 6 g of fibre and no more than 5 g of sugar in 100 g. Other foods will not appear there.")}</>)}
    </>,
    <>
      {text("ingredients", food ? "Ingredients" : "What is it made of?", { max: 1500, lines: 2, example: food ? "Groundnut kernels" : "Clay" })}
      {text("allergens", food ? "Allergy information" : "Safety and care", { max: 500, example: food ? "Contains peanuts" : "Wash before first use", ...(food ? { join: true, picks: ["Contains nuts", "Contains milk", "Contains wheat (gluten)", "Contains sesame", "Contains soy", "None listed on the pack"] } : {}) })}
      {text("origin", "Where is it from?", { max: 120, example: "Tamil Nadu", picks: ["Tamil Nadu", "Kerala", "Karnataka", "Andhra Pradesh", "India"] })}
      {text("storage", "How to store it", { max: 500, example: "Store in a cool, dry place away from sunlight.", picks: food ? ["Store in a cool, dry place away from sunlight.", "Keep in the fridge.", "Keep frozen."] : ["Store in a dry place."] })}
      {box("best_before", "Best before", <input type="date" aria-labelledby="pe-best_before-label" value={draft.best_before} onChange={event => set("best_before", event.target.value)} />, { optional: true, hint: "After this date the shop stops selling it." })}
      {food && <fieldset className="pe-nutrition"><legend>Nutrition, in grams</legend><p>Copy the numbers from the pack. The shop shows 0 g if you leave them.</p><div>{number("protein_g", "Protein", { unit: "g" })}{number("fibre_g", "Fibre", { unit: "g" })}{number("sugar_g", "Sugar", { unit: "g" })}</div>{text("nutrition_basis", "These numbers are for", { max: 60, picks: ["per 100 g", "per 100 ml"] })}</fieldset>}
      {food && more(<>{number("carbohydrate_g", "Total carbohydrate", { unit: "g", optional: true })}{number("glycemic_index", "Glycaemic index (GI)", { step: "1", optional: true, hint: "Only if this product was tested." })}{text("glycemic_source", "Web link that proves the GI", { max: 1000, optional: true, example: "https://" })}</>)}
    </>,
    <>
      {box("good_points", "What is good about it?", <PointsEditor tone="good" labelId="pe-good_points-label" points={draft.good_points} onChange={points => set("good_points", points)} picks={food ? goodPicks : []} automatic={draft.auto_good_points ? labelGoodPoints(draft) : []} />, { optional: true, hint: "Only what the pack proves. Never say it treats or prevents an illness." })}
      {food && tick("auto_good_points", "Add good points from the label by itself", "Uses the nutrition numbers and words such as sprouted or cold pressed.")}
      {box("avoid_points", food ? "Who should avoid it, or be careful?" : "What should people avoid?", <PointsEditor tone="care" labelId="pe-avoid_points-label" points={draft.avoid_points} onChange={points => set("avoid_points", points)} picks={food ? avoidPicks : []} automatic={labelCarePoints(draft)} />, { optional: true, hint: "Such as newborns, allergies, or how not to use it. Copy it from the pack." })}
    </>,
    <>
      {missing.length > 0 ? <div className="pe-todo"><strong>{missing.length === 1 ? "One thing left to fill in" : `${missing.length} things left to fill in`}</strong><ul>{missing.map(item => <li key={item.key}><button type="button" onClick={() => go(item.key)}>{item.text}<span aria-hidden="true">→</span></button></li>)}</ul></div>
        : <p className="pe-done"><b aria-hidden="true">✓</b>Everything needed is filled in.</p>}
      {box("status", "Who can see it?", <div className="pe-choice" role="radiogroup" aria-labelledby="pe-status-label">{([["published", "Everyone", "It goes in the shop when you save."], ["draft", "Only your team", "It is kept as a draft. Put it in the shop later."]] as const).map(([value, title, hint]) => <label key={value}><input type="radio" name="status" checked={draft.status === value} onChange={() => set("status", value)} /><span><strong>{title}</strong><small>{hint}</small></span></label>)}</div>)}
      {draft.status === "published" && (!draft.image_url || !(Number(draft.stock) > 0)) && <ul className="pe-advice">{!draft.image_url && <li><button type="button" onClick={() => go("image_url")}>Add a photo</button> Products without one rarely sell.</li>}{!(Number(draft.stock) > 0) && <li><button type="button" onClick={() => go("stock")}>Add your stock</button> With 0 it will show as Sold out.</li>}</ul>}
      {text("location", "Where is it kept?", { max: 60, example: "A-01", hint: "Shelf or box, for your team." })}
    </>,
  ];

  return <dialog ref={dialog} className="pe" aria-labelledby="pe-title" onCancel={event => { event.preventDefault(); if (leaving) setLeaving(false); else close(); }}>
    <form noValidate onSubmit={submit} onChange={() => setError("")} onFocus={event => { const key = (event.target as HTMLElement).closest<HTMLElement>("[data-key]")?.dataset.key as Key | undefined; if (key) setActive(key); }} onPointerDown={event => { const key = (event.target as HTMLElement).closest<HTMLElement>("[data-key]")?.dataset.key as Key | undefined; if (key) setActive(key); }}>
      <header className="pe-top"><h2 id="pe-title">{product ? `Edit ${draft.name || "product"}` : "Add a product"}</h2>{product && <a className="pe-guide" href={`/guides/${product.id}`} target="_blank" rel="noopener noreferrer">Product guide</a>}<button type="button" className="pe-peek" aria-pressed={preview} onClick={() => setPreview(!preview)}>{preview ? "Hide shop view" : "Show shop view"}</button><button type="button" className="pe-close" aria-label="Close" disabled={busy} onClick={close}>×</button></header>
      <nav className="pe-steps" aria-label="Steps"><ol>{steps.map((item, index) => { const left = missing.filter(entry => item.keys.includes(entry.key)).length, done = !left && (index < step || !!product || (index > 0 && index < steps.length - 1)); return <li key={item.title}><button type="button" aria-current={index === step ? "step" : undefined} className={done && index < steps.length - 1 ? "is-done" : tried && left ? "is-wrong" : undefined} disabled={busy} onClick={() => open(index)}><i aria-hidden="true">{done && index < steps.length - 1 && index !== step ? "✓" : index + 1}</i><span>{item.title}</span></button></li>; })}</ol></nav>
      <div className={`pe-split${preview ? "" : " is-form-only"}`}>
        <div className="pe-form" ref={body}><fieldset disabled={busy}>
          {matches.length > 0 && accepted.current !== identity && compared.current === identity && <div className="pe-matches" role="alert"><h3>You may already have this product</h3><p>Open it to change its price or stock. For another size, find it in the list and use + Pack.</p><ul>{matches.map(match => <li key={match.product_id}><span><strong>{match.name}</strong><small>{[match.brand, match.pack_size, money(match.price), `${match.stock} in stock`, match.status === "published" ? "In the shop" : "Draft"].filter(Boolean).join(" · ")}</small>{match.same_pack && <em>Same size</em>}</span><button type="button" className="secondary" onClick={() => void openExisting(match.product_id)}>Open this one</button></li>)}</ul><button type="button" className="secondary" onClick={() => { accepted.current = identity; setMatches([]); if (last) void save(); else open(step + 1); }}>No, mine is different</button></div>}
          <p className="pe-intro">{steps[step].intro}</p>
          {screens[step]}
        </fieldset></div>
        {preview && <aside className="pe-preview"><ShopPreview draft={draft} family={family} active={active} onPick={go} uploading={uploading} /></aside>}
      </div>
      {error && <p className="pe-error" role="alert">{error}</p>}
      {leaving ? <footer className="pe-bottom is-leaving" role="alertdialog" aria-label="Close without saving?"><strong>Close without saving? What you typed will be lost.</strong><button type="button" className="secondary" onClick={onClose}>Close without saving</button><button type="button" className="primary" autoFocus onClick={() => setLeaving(false)}>Keep going</button></footer>
        : <footer className="pe-bottom"><button type="button" className="secondary" disabled={busy} onClick={() => step ? open(step - 1) : close()}>{step ? "Back" : "Cancel"}</button><span>Step {step + 1} of {steps.length}</span>
          {product && !last && <button type="button" className="secondary" disabled={blocked} onClick={() => void save()}>Save changes</button>}
          <button className="primary" disabled={blocked}>{uploading.length ? "Uploading photo…" : busy ? "One moment…" : !last ? "Next" : draft.status === "published" ? "Save and show in shop" : "Save as draft"}</button></footer>}
    </form>
  </dialog>;
}
