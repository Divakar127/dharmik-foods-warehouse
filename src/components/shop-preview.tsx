"use client";
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { money } from "../shared/catalog";
import { displayFor, type ProductFamily, type ScaleSetting } from "../shared/families";
import { HighlightMark } from "../shared/highlight-icon";
import { carePoints, describe, goodPoints, topHighlights, type Highlight } from "../shared/product-highlights";
import { isFood, type Draft, type Key } from "../lib/product-draft";
import { useStoreUrl } from "./app-shell";

/* A working copy of the storefront's phone pages (apps/storefront: products/[id]/page.tsx and product-card.tsx).
   Every spot knows which form field fills it, so the form can light it up and a tap on it can open the field. */

const Link = createContext<{ active: Key | null; pick: (key: Key) => void }>({ active: null, pick: () => {} });

/** One spot on the page. The first key is the field a tap opens; the others light it up too. */
function Spot({ keys, label, empty = false, className = "", children }: { keys: Key[]; label: string; empty?: boolean; className?: string; children: ReactNode }) {
  const { active, pick } = useContext(Link), on = !!active && keys.includes(active);
  return <div className={`sp-spot ${className}${on ? " is-on" : ""}${empty ? " is-empty" : ""}`} data-spot={keys.join(" ")} title={`Fill in: ${label}`} onClick={event => { event.stopPropagation(); pick(keys[0]); }}>
    {on && <span className="sp-label">{label}</span>}{children}
  </div>;
}

const cardOnly = new Set<Key>(["badge_text", "badge_tone", "show_discount", "show_stock", "low_stock_threshold"]);
const unseen: Partial<Record<Key, string>> = {
  location: "Customers don’t see this. It helps your team find the pack.",
  sku: "Customers don’t see this. It is given automatically.",
  sugar_smart: "This also lists the product on the “High in fibre, low in sugar” page, if its fibre and sugar figures fit.",
  status: "This decides if customers can see the product at all.",
};
const tones = { navy: "#1f3b7a", green: "#2f6b45", amber: "#b7791f" };
const packLabel = (pack: string) => pack.replace(/^(\d+(?:\.\d+)?)\s*l(?:itre)?$/i, (_, amount: string) => `${amount} ${Number(amount) === 1 ? "litre" : "litres"}`);
function rate(pack: string, price: number, per: 100 | 1000) {
  const match = pack.trim().match(/^(\d+(?:\.\d+)?)\s*(kg|g|ml|l)$/i);
  if (!match || !(price > 0) || !Number(match[1])) return "";
  const liquid = /^(ml|l)$/i.test(match[2]), amount = Number(match[1]) * (/^(kg|l)$/i.test(match[2]) ? 1000 : 1);
  return `${money(String(price / amount * per))} ${per === 100 ? `/ 100 ${liquid ? "ml" : "g"}` : `per ${liquid ? "litre" : "kg"}`}`;
}
const word = (scale: ScaleSetting, level: number) => level <= 2 ? scale.low : level === 3 ? "Medium" : scale.high;

export function ShopPreview({ draft, family, active, onPick, uploading }: { draft: Draft; family?: ProductFamily; active: Key | null; onPick: (key: Key) => void; uploading: string[] }) {
  const store = useStoreUrl(), frame = useRef<HTMLDivElement>(null);
  const [forced, setForced] = useState<{ key: Key | null; view: "page" | "card" } | null>(null);
  const [photo, setPhoto] = useState(0);
  const view = forced && forced.key === active ? forced.view : active && cardOnly.has(active) ? "card" : "page";

  // Bring the spot being filled into view, moving only the preview.
  useEffect(() => {
    const box = frame.current, spot = active && box?.querySelector<HTMLElement>(`[data-spot~="${active}"]`);
    if (box && active === "status") box.scrollTo({ top: 0 });
    if (!box || !spot) return;
    const outer = box.getBoundingClientRect(), inner = spot.getBoundingClientRect();
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    box.scrollTo({ top: box.scrollTop + inner.top - outer.top - Math.max(28, (outer.height - inner.height) / 2), behavior: calm ? "instant" : "smooth" });
  }, [active, view]);

  const src = (value: string) => value.startsWith("/") ? `${store}${value}` : value;
  const photos = [draft.image_url, ...draft.gallery_images].filter(Boolean).map(src).concat(uploading);
  const shown = photos[Math.min(photo, Math.max(0, photos.length - 1))];
  useEffect(() => { setPhoto(0); }, [draft.image_url]);
  const price = Number(draft.price), was = Number(draft.compare_at_price), cheaper = price > 0 && was > price;
  const saving = cheaper ? Math.round((1 - price / was) * 100) : 0;
  const stock = Number(draft.stock), out = draft.force_sold_out || stock <= 0;
  const food = isFood(draft.category), display = displayFor(family), inFamily = !!draft.family_slug;
  const uses = draft.best_for.split(/[,/;]/).map(value => value.trim()).filter(Boolean);
  const alias = draft.search_aliases.find(Boolean);
  const pack = draft.pack_size.trim() ? packLabel(draft.pack_size.trim()) : "";
  const good = goodPoints(draft), care = carePoints(draft), top = topHighlights(good, care), told = describe(draft);
  const strip = (tone: "good" | "care", points: Highlight[]) => points.map(point => <span key={point.id} data-tone={tone}><i><HighlightMark icon={point.icon} size={18} /></i>{point.short}</span>);
  const group = (key: "good_points" | "avoid_points", tone: "good" | "care", title: string, points: Highlight[], hint: string) => <Spot keys={key === "good_points" ? [key, "auto_good_points"] : [key]} label={title} empty={!points.length} className="sp-points"><div data-tone={tone}><b>{title}</b>{points.length ? points.map(point => <p key={point.id}><i><HighlightMark icon={point.icon} size={16} /></i><span><strong>{point.title}</strong>{point.detail && <small>{point.detail}</small>}</span></p>) : <p>{hint}</p>}</div></Spot>;
  const note = active && unseen[active];
  const scale = (key: "flavour_level" | "effort_level", setting: ScaleSetting) => <Spot keys={[key]} label={setting.label} empty={!draft[key]} className="sp-scale">
    <div><b>{setting.label}</b><span>{draft[key] ? word(setting, draft[key]) : "Not set"}</span></div>
    <p>{[1, 2, 3, 4, 5].map(step => <i key={step} className={step === draft[key] ? "is-now" : step < draft[key] ? "is-past" : undefined} />)}</p>
    <div><small>{setting.low}</small><small>{setting.high}</small></div>
  </Spot>;
  const fact = (key: Key, title: string, hint: string, also: Key[] = []) => <Spot keys={[key, ...also]} label={title} empty={!draft[key]} className="sp-fact"><dt>{title}</dt><dd>{String(draft[key] || hint)}</dd></Spot>;

  return <Link.Provider value={{ active, pick: onPick }}>
    <div className="sp-head"><strong>What customers will see</strong>
      <div role="group" aria-label="Preview">{(["page", "card"] as const).map(name => <button type="button" key={name} aria-pressed={view === name} onClick={() => setForced({ key: active, view: name })}>{name === "page" ? "Product page" : "In the shop list"}</button>)}</div>
    </div>
    <div className="sp-phone">
      <div className="sp-bar"><b>Dharmik Foods</b><Spot keys={["search_aliases"]} label="Search words" className="sp-search">⌕ <span>{alias ? `Finds it when they type “${alias}”` : "Search products"}</span></Spot></div>
      <div className="sp-screen" ref={frame} role="region" aria-label="Live preview of the shop page">
        {view === "page" ? <>
          <div className="sp-crumbs"><Spot keys={["category"]} label="Category" empty={!draft.category}><span>{draft.category || "Category"}</span></Spot>{inFamily && <><span>/</span><Spot keys={["family_slug"]} label="Range"><span>{family?.name || draft.family_slug}</span></Spot></>}</div>
          {inFamily && <div className="sp-ribbon"><Spot keys={["variety_name", "swatch"]} label={active === "swatch" ? "Colour dot" : "Kind"} empty={!draft.variety_name} className="sp-kind"><i style={{ background: draft.swatch || "#c9b99a" }} />{draft.variety_name || "Kind"}</Spot><span className="sp-other"><i /></span><span className="sp-other"><i /></span></div>}
          <Spot keys={["image_url"]} label="Main photo" empty={!photos.length} className="sp-photo">{shown ? <img src={shown} alt="" /> : <span>Your photo goes here</span>}{uploading.length > 0 && <em>Uploading…</em>}</Spot>
          <Spot keys={["gallery_images"]} label="More photos" empty={photos.length < 2} className="sp-thumbs">{photos.length > 1 ? photos.map((value, index) => <img key={value} src={value} alt="" className={index === photo ? "is-now" : undefined} onMouseEnter={() => setPhoto(index)} />) : <><span /><span /><span /><small>More photos</small></>}</Spot>
          {(draft.image_credit || active === "image_credit" || active === "image_source") && <Spot keys={["image_credit", "image_source"]} label="Photo credit" empty={!draft.image_credit} className="sp-credit">{draft.image_credit || "Photo credit"}</Spot>}
          {inFamily ? <div className="sp-tags">
            <Spot keys={["preparation"]} label="How it is made" empty={!draft.preparation}>{draft.preparation || "How it is made"}</Spot>
            <Spot keys={["variety_group"]} label="Type" empty={!draft.variety_group}>{draft.variety_group || "Type"}</Spot>
            <Spot keys={["brand"]} label="Brand" empty={!draft.brand}>{draft.brand || "Brand"}</Spot>
          </div> : <Spot keys={["collection"]} label="Shop section" className="sp-eyebrow">{draft.collection}</Spot>}
          <Spot keys={["name"]} label="Product name" empty={!draft.name} className="sp-name">{draft.name || "Product name"}</Spot>
          {inFamily ? <Spot keys={["taste_notes"]} label="Taste" empty={!draft.taste_notes} className="sp-lead">{draft.taste_notes || "How it tastes, in one line"}</Spot>
            : <Spot keys={["description"]} label="Description" empty={!draft.description} className="sp-lead">{told.about || "A few words about the product"}</Spot>}
          {top.good.length + top.care.length > 0 && <div className="sp-strip">{strip("good", top.good)}{strip("care", top.care)}</div>}
          <div className="sp-panel">
            <div className="sp-price">
              <Spot keys={["price"]} label="Selling price" empty={!(price > 0)}><b>{price > 0 ? money(draft.price) : "₹ Price"}</b></Spot>
              {(was > 0 || active === "compare_at_price") && <Spot keys={["compare_at_price"]} label="Old price" empty={!(was > 0)}><del>{was > 0 ? money(draft.compare_at_price) : "₹ Old price"}</del>{saving > 0 && <em>Save {saving}%</em>}</Spot>}
              <Spot keys={["stock", "force_sold_out"]} label="Stock" className={`sp-stock${out ? " is-out" : ""}`}>{out ? "Sold out" : "In stock"}</Spot>
              <small>{[pack, rate(draft.pack_size, price, 100), "including applicable taxes"].filter(Boolean).join(" · ")}</small>
            </div>
            <Spot keys={["pack_size", "variant_label", "variant_group"]} label="Pack size" empty={!pack} className="sp-pack"><i>✓</i><span><b>{!inFamily && draft.variant_label ? draft.variant_label : pack || "Pack size"}</b><small>{rate(draft.pack_size, price, 1000) || "Such as 500 g or 1 l"}</small></span><b>{price > 0 ? money(draft.price) : "₹"}</b></Spot>
            <span className={`sp-buy${out ? " is-out" : ""}`}>{out ? "Tell me when it’s back" : "Add to cart"}</span>
          </div>
          {group("good_points", "good", "Good to know", good, "What is good about it")}
          {group("avoid_points", "care", food ? "Who should be careful" : "Take care", care, "Who should avoid it")}
          {inFamily && <div className="sp-profile"><strong>Where it sits in the {(family?.name || "").toLocaleLowerCase()} family</strong>{scale("flavour_level", display.primary)}{scale("effort_level", display.secondary)}
            <Spot keys={["best_for"]} label="Best for" empty={!uses.length} className="sp-uses"><b>Best for</b>{(uses.length ? uses : ["Frying", "Sweets"]).map(use => <span key={use}>{use}</span>)}</Spot></div>}
          <h4>Product details</h4>
          <dl>
            {inFamily && <Spot keys={["description"]} label="Description" empty={!draft.description} className="sp-fact"><dt>What it is</dt><dd>{told.about || "A few words about the product"}</dd></Spot>}
            <Spot keys={["how_to_use"]} label="How to use" empty={!told.use} className="sp-fact"><dt>How to use</dt><dd>{told.use || "How to cook or serve it"}</dd></Spot>
            {told.pack && <Spot keys={["description"]} label="Description" className="sp-fact"><dt>Pack</dt><dd>{told.pack}</dd></Spot>}
            {fact("ingredients", food ? "Ingredients" : "Made of", "As written on the pack")}
            {fact("allergens", food ? "Allergy information" : "Safety & care", "As written on the pack")}
            {fact("origin", "Origin", "Where it comes from")}
            {fact("storage", "Storage", "How to keep it fresh")}
            {(draft.best_before || active === "best_before") && fact("best_before", "Best before", "Date on the pack")}
            {(draft.glycemic_index !== "" || active === "glycemic_index" || active === "glycemic_source") && fact("glycemic_index", "Glycaemic index", "Only if tested", ["glycemic_source"])}
          </dl>
          {food && <div className="sp-nutrition"><strong>Nutrition at a glance</strong><Spot keys={["nutrition_basis"]} label="Values are for">{draft.nutrition_basis || "per 100 g"}</Spot><div>{([["protein_g", "Protein"], ["fibre_g", "Fibre"], ["sugar_g", "Sugar"], ...(draft.carbohydrate_g || active === "carbohydrate_g" ? [["carbohydrate_g", "Carbs"]] : [])] as [Key, string][]).map(([key, title]) => <Spot key={key} keys={[key]} label={title}><small>{title}</small><b>{String(draft[key] || 0)} g</b></Spot>)}</div></div>}
        </> : <div className="sp-list">
          <article>
            <div className="sp-card-photo"><Spot keys={["image_url"]} label="Main photo" empty={!photos.length} className="sp-photo">{shown ? <img src={shown} alt="" /> : <span>Photo</span>}</Spot>
              <div className="sp-badges">{(draft.show_discount ? saving > 0 : active === "show_discount") && <Spot keys={["show_discount"]} label="Offer label" empty={!draft.show_discount}><span style={{ background: "#b3261e" }}>{draft.show_discount ? `${saving}% off` : "Offer hidden"}</span></Spot>}
                {(draft.badge_text || active === "badge_text" || active === "badge_tone") && <Spot keys={["badge_text", "badge_tone"]} label="Badge" empty={!draft.badge_text}><span style={{ background: tones[draft.badge_tone] }}>{draft.badge_text || "Badge"}</span></Spot>}</div></div>
            <Spot keys={["name", "variety_name"]} label="Product name" empty={!draft.name} className="sp-card-name">{inFamily && <i style={{ background: draft.swatch || "#c9b99a" }} />}{draft.variety_name || draft.name || "Product name"}</Spot>
            <Spot keys={["pack_size"]} label="Pack size" empty={!pack} className="sp-card-pack">{pack || "Pack size"}</Spot>
            <Spot keys={["price", "compare_at_price"]} label="Price" empty={!(price > 0)} className="sp-card-price"><b>{price > 0 ? money(draft.price) : "₹ Price"}</b>{cheaper && <del>{money(draft.compare_at_price)}</del>}</Spot>
            <Spot keys={["stock", "show_stock", "low_stock_threshold", "force_sold_out"]} label="Stock message" className="sp-card-stock">{out ? "Sold out" : draft.show_stock && stock <= draft.low_stock_threshold ? `Only ${stock} left` : active === "show_stock" || active === "low_stock_threshold" ? "No message while there is plenty" : ""}</Spot>
            <span className={`sp-buy${out ? " is-out" : ""}`}>{out ? "Sold out" : "Add +"}</span>
          </article>
          <article className="is-ghost" aria-hidden="true"><i /><i /><i /><i /></article>
        </div>}
      </div>
      {draft.status === "draft" && <span className="sp-draft">Draft: not in the shop yet</span>}
    </div>
    <p className="sp-tip">{note || "Tap any part of the page to fill it in."}</p>
  </Link.Provider>;
}
