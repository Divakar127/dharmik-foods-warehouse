"use client";
import type { ReactNode } from "react";
import type { Product } from "../shared/catalog";
import { axisOptions, lensModes, type FamilyAxis, type FamilyDisplay, type FamilyLens, type ScaleSetting } from "../shared/families";
import { Field, Select } from "./select";

export type Variety = { name: string; swatch: string; group: string; preparation: string; brand: string; origin: string; taste_notes: string; primary: number; secondary: number; uses: string[]; price: number };
type Which = "primary" | "secondary";

const NO_SWATCH = "#b7a68a";
/** One entry per variety (the warehouse lists every pack SKU separately). */
export function varietiesFrom(products: Product[]): Variety[] {
  const seen = new Map<string, Variety>();
  for (const product of products) {
    const name = product.variety_name || product.name, key = name.toLocaleLowerCase(), price = Number(product.price);
    const existing = seen.get(key);
    if (existing) { existing.price = Math.min(existing.price, price); continue; }
    seen.set(key, { name, swatch: product.swatch || NO_SWATCH, group: product.variety_group || "", preparation: product.preparation || "", brand: product.brand || "", origin: product.origin || "", taste_notes: product.taste_notes || "",
      primary: product.flavour_level || 0, secondary: product.effort_level || 0, uses: (product.best_for || "").split(/[,/;]/).map(value => value.trim()).filter(Boolean), price });
  }
  return [...seen.values()];
}
/** Shown in the preview while a family has no varieties yet, clearly labelled as an example. */
export const exampleVarieties: Variety[] = [
  ["Light & floral", "#f1d27c", 1, 1, "Whole", "Everyday"], ["Golden", "#dba140", 2, 2, "Whole", "Everyday"], ["Amber", "#b8742a", 3, 2, "Split", "Everyday"],
  ["Deep amber", "#8c4a1c", 4, 4, "Split", "Special"], ["Dark & bold", "#5a2c10", 5, 5, "Whole", "Special"],
].map(([name, swatch, primary, secondary, preparation, group]) => ({ name: String(name), swatch: String(swatch), primary: Number(primary), secondary: Number(secondary), preparation: String(preparation), group: String(group), brand: "", origin: "", taste_notes: "", uses: ["Breakfast", "Baking"], price: 180 + Number(primary) * 30 }));

const axisKey: Record<FamilyAxis, keyof Variety> = { variety_group: "group", preparation: "preparation", brand: "brand", origin: "origin", taste_notes: "taste_notes" };
const valuesOf = (varieties: Variety[], axis: FamilyAxis) => [...new Set(varieties.map(variety => String(variety[axisKey[axis]])).filter(Boolean))];
const word = (scale: ScaleSetting, level: number) => !level ? "" : level <= 2 ? scale.low : level === 3 ? "Medium" : scale.high;
const rupees = (value: number) => `₹${value.toLocaleString("en-IN", { maximumFractionDigits: 0 })}`;

export function readiness(mode: FamilyLens, display: FamilyDisplay, varieties: Variety[]): { ok: boolean; text: string } {
  if (!varieties.length) return { ok: false, text: "Add varieties first" };
  const scaled = (which: Which) => varieties.filter(variety => variety[which]).length;
  switch (mode) {
    case "spectrum": return scaled(display.spectrum_scale) >= 2 ? { ok: true, text: `${scaled(display.spectrum_scale)} of ${varieties.length} placed on the scale` } : { ok: false, text: `Set “${display[display.spectrum_scale].label}” on 2+ varieties` };
    case "map": { const rows = valuesOf(varieties, display.map_rows).length, columns = valuesOf(varieties, display.map_columns).length; return rows >= 2 && columns >= 2 ? { ok: true, text: `${rows} × ${columns} grid` } : { ok: false, text: "Needs 2+ values in both grid fields" }; }
    case "table": return varieties.length >= 2 ? { ok: true, text: `${varieties.length} rows` } : { ok: false, text: "Needs 2+ varieties" };
    case "plot": { const both = varieties.filter(variety => variety.primary && variety.secondary).length; return both >= 3 ? { ok: true, text: `${both} varieties plotted` } : { ok: false, text: "Set both scales on 3+ varieties" }; }
    case "tiles": { const coloured = varieties.filter(variety => variety.swatch !== NO_SWATCH).length; return coloured >= 2 ? { ok: true, text: `${coloured} colour tiles` } : { ok: false, text: "Give 2+ varieties a swatch colour" }; }
    case "tabs": { const groups = valuesOf(varieties, "variety_group").length; return groups >= 2 ? { ok: true, text: `${groups} tabs` } : { ok: false, text: "Set a Variety group on the varieties" }; }
    case "use": { const uses = new Set(varieties.flatMap(variety => variety.uses)).size; return uses >= 2 ? { ok: true, text: `${uses} chips` } : { ok: false, text: "Add Best for to varieties" }; }
    default: return { ok: true, text: "Always available" };
  }
}
/** Same fallback rules as the storefront, so the preview never shows something the store won’t. */
export function resolvedMode(mode: FamilyLens, display: FamilyDisplay, varieties: Variety[]): Exclude<FamilyLens, "auto"> {
  if (mode !== "auto") return readiness(mode, display, varieties).ok || mode === "none" ? mode : readiness("table", display, varieties).ok ? "table" : "use";
  return varieties.filter(variety => variety[display.spectrum_scale]).length >= 3 ? "spectrum" : readiness("map", display, varieties).ok ? "map" : "use";
}

export function ModeArt({ mode }: { mode: FamilyLens }) {
  const art: Record<FamilyLens, ReactNode> = {
    spectrum: <span className="mode-art mode-art-spectrum"><b /><span>{["#f3d27a", "#dba140", "#a9661f", "#5a2c10"].map(colour => <i key={colour} style={{ background: colour }} />)}</span></span>,
    map: <span className="mode-art mode-art-map">{Array.from({ length: 9 }, (_, index) => <i key={index} className={[0, 4, 5, 7].includes(index) ? "on" : undefined} />)}</span>,
    table: <span className="mode-art mode-art-table">{[0, 1, 2, 3].map(row => <span key={row}><i style={{ background: ["#f3d27a", "#dba140", "#a9661f", "#5a2c10"][row] }} /><b /><em style={{ width: `${30 + row * 12}%` }} /></span>)}</span>,
    plot: <span className="mode-art mode-art-plot">{[[18, 70], [40, 40], [62, 58], [80, 22], [30, 20]].map(([x, y], index) => <i key={index} style={{ left: `${x}%`, top: `${y}%`, background: ["#f3d27a", "#dba140", "#a9661f", "#5a2c10", "#c9862e"][index] }} />)}</span>,
    tiles: <span className="mode-art mode-art-tiles">{["#f3d27a", "#dba140", "#a9661f", "#5a2c10"].map(colour => <i key={colour} style={{ background: colour }} />)}</span>,
    tabs: <span className="mode-art mode-art-tabs"><span><b className="on" /><b /><b /></span><span>{[0, 1, 2].map(index => <i key={index} />)}</span></span>,
    use: <span className="mode-art mode-art-use"><i className="on" /><i /><i /><i /><i /></span>,
    none: <span className="mode-art mode-art-cards"><i /><i /><i /><i /></span>,
    auto: <span className="mode-art mode-art-auto"><svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round"><path d="M12 3l1.9 4.6L18.5 9.5l-4.6 1.9L12 16l-1.9-4.6L5.5 9.5l4.6-1.9z" /><path d="M18.5 15.5l.8 1.9 1.9.8-1.9.8-.8 1.9-.8-1.9-1.9-.8 1.9-.8z" /></svg></span>,
  };
  return <span aria-hidden="true">{art[mode]}</span>;
}

export function ModePicker({ lens, display, varieties, onLens }: { lens: FamilyLens; display: FamilyDisplay; varieties: Variety[]; onLens: (lens: FamilyLens) => void }) {
  return <div className="display-modes" role="radiogroup" aria-label="Storefront display mode">
    {lensModes.map(mode => {
      const status = mode.value === "auto" ? { ok: true, text: `Shows: ${lensModes.find(item => item.value === resolvedMode("auto", display, varieties))?.label}` } : readiness(mode.value, display, varieties);
      return <button type="button" role="radio" aria-checked={lens === mode.value} key={mode.value} className={`display-mode${lens === mode.value ? " is-selected" : ""}`} onClick={() => onLens(mode.value)}>
        <ModeArt mode={mode.value} />
        <strong>{mode.label}</strong>
        <span>{mode.summary}</span>
        <em>Best for: {mode.bestFor}</em>
        <small className={status.ok ? "is-ready" : "is-missing"}>{status.ok ? "✓ " : "! "}{status.text}</small>
      </button>;
    })}
  </div>;
}

export function ModeSettings({ lens, display, varieties, onDisplay }: { lens: FamilyLens; display: FamilyDisplay; varieties: Variety[]; onDisplay: (display: FamilyDisplay) => void }) {
  const set = <K extends keyof FamilyDisplay>(key: K, value: FamilyDisplay[K]) => onDisplay({ ...display, [key]: value });
  const shown = resolvedMode(lens, display, varieties);
  const scaleOptions = [{ value: "primary", label: display.primary.label, description: `Scale 1 · ${display.primary.low} → ${display.primary.high}` }, { value: "secondary", label: display.secondary.label, description: `Scale 2 · ${display.secondary.low} → ${display.secondary.high}` }];
  const axisChoices = (other: FamilyAxis) => axisOptions.map(option => ({ ...option, disabled: option.value === other, description: option.value === other ? "Used by the other axis" : `${option.description}${varieties.length ? ` · ${valuesOf(varieties, option.value).length} values` : ""}` }));
  const placeholder = shown === "map" ? "The range at a glance" : shown === "table" ? "Compare the whole range" : shown === "plot" ? "Find your spot" : shown === "tiles" ? "Every shade of the range" : shown === "use" ? display.uses_title : `From ${display[display.spectrum_scale].low.toLocaleLowerCase()} to ${display[display.spectrum_scale].high.toLocaleLowerCase()}`;
  return <div className="mode-settings">
    {lens !== shown && lens !== "auto" && <p className="mode-fallback" role="status">This family doesn’t have the data for {lensModes.find(mode => mode.value === lens)?.label.toLocaleLowerCase()} yet ({readiness(lens, display, varieties).text.toLocaleLowerCase()}). Shoppers will see <strong>{lensModes.find(mode => mode.value === shown)?.label}</strong> until it does.</p>}
    {shown !== "none" && shown !== "tabs" && <div className="form-grid">
      <label>Panel heading<input maxLength={80} value={display.title} placeholder={placeholder} onChange={event => set("title", event.target.value)} /><small>Leave blank to use “{placeholder}”.</small></label>
      <label>Supporting line<input maxLength={160} value={display.subtitle} placeholder="Optional one-line explanation" onChange={event => set("subtitle", event.target.value)} /></label>
    </div>}
    {(shown === "spectrum" || shown === "tiles") && <div className="form-grid"><Field label={shown === "tiles" ? "Order tiles by" : "Arrange varieties by"} hint="Uses each variety’s level for this scale."><Select label="Arrange by" value={display.spectrum_scale} onChange={value => set("spectrum_scale", value as Which)} options={scaleOptions} /></Field></div>}
    {shown === "map" && <div className="form-grid">
      <Field label="Grid rows"><Select label="Grid rows" value={display.map_rows} onChange={value => set("map_rows", value as FamilyAxis)} options={axisChoices(display.map_columns)} /></Field>
      <Field label="Grid columns"><Select label="Grid columns" value={display.map_columns} onChange={value => set("map_columns", value as FamilyAxis)} options={axisChoices(display.map_rows)} /></Field>
    </div>}
    {shown === "plot" && <p className="mode-note">Across: <strong>{display.primary.label}</strong> ({display.primary.low} → {display.primary.high}). Up: <strong>{display.secondary.label}</strong> ({display.secondary.low} → {display.secondary.high}). Rename them in step 3.</p>}
    <div className="form-grid">
      {shown !== "use" && <label className="checkbox-field"><input type="checkbox" checked={display.show_uses} onChange={event => set("show_uses", event.target.checked)} />Also show use-case chips</label>}
      {(shown === "use" || display.show_uses) && <label>Chips heading<input required maxLength={60} value={display.uses_title} onChange={event => set("uses_title", event.target.value)} /><small>e.g. What are you cooking? · What is it for?</small></label>}
    </div>
  </div>;
}

export const SCALE_PRESETS: Record<string, ScaleSetting> = {
  flavour: { label: "Flavour", low: "Mild", high: "Robust" }, colour: { label: "Colour", low: "Light", high: "Dark" }, effort: { label: "Cooking effort", low: "Quick", high: "Plan ahead" },
  sweetness: { label: "Sweetness", low: "Less sweet", high: "Very sweet" }, heat: { label: "Spice heat", low: "Gentle", high: "Hot" }, texture: { label: "Texture", low: "Soft", high: "Firm" },
  grain: { label: "Grain size", low: "Fine", high: "Coarse" }, strength: { label: "Strength", low: "Light", high: "Strong" }, aroma: { label: "Aroma", low: "Subtle", high: "Intense" },
};
const presetOptions = [{ value: "", label: "Custom wording" }, ...Object.entries(SCALE_PRESETS).map(([value, scale]) => ({ value, label: scale.label, description: `${scale.low} → ${scale.high}` }))];

function ScaleCard({ title, scale, onChange }: { title: string; scale: ScaleSetting; onChange: (scale: ScaleSetting) => void }) {
  const preset = Object.entries(SCALE_PRESETS).find(([, value]) => value.label === scale.label && value.low === scale.low && value.high === scale.high)?.[0] || "";
  return <div className="scale-editor">
    <div className="scale-editor-head"><strong>{title}</strong><div className="scale-editor-sample" aria-hidden="true"><span>{scale.low || "Low"}</span>{[1, 2, 3, 4, 5].map(step => <i key={step} className={step <= 3 ? "on" : undefined} />)}<span>{scale.high || "High"}</span></div></div>
    <div className="scale-editor-grid">
      <Field label="Quick start"><Select label={`${title} preset`} value={preset} onChange={key => key && onChange(SCALE_PRESETS[key])} options={presetOptions} /></Field>
      <label>Scale name<input required maxLength={40} value={scale.label} onChange={event => onChange({ ...scale, label: event.target.value })} /></label>
      <label>Level 1 means<input required maxLength={30} value={scale.low} onChange={event => onChange({ ...scale, low: event.target.value })} /></label>
      <label>Level 5 means<input required maxLength={30} value={scale.high} onChange={event => onChange({ ...scale, high: event.target.value })} /></label>
    </div>
  </div>;
}
export function ScaleSettings({ display, onDisplay }: { display: FamilyDisplay; onDisplay: (display: FamilyDisplay) => void }) {
  return <div className="display-scales">
    <ScaleCard title="Scale 1" scale={display.primary} onChange={primary => onDisplay({ ...display, primary })} />
    <ScaleCard title="Scale 2" scale={display.secondary} onChange={secondary => onDisplay({ ...display, secondary })} />
  </div>;
}

/** The overview panel exactly as the storefront will draw it, in miniature. */
export function LensPreview({ mode, display, varieties }: { mode: Exclude<FamilyLens, "auto">; display: FamilyDisplay; varieties: Variety[] }) {
  const heading = (fallback: string) => <h5>{display.title || fallback}</h5>;
  const which = display.spectrum_scale, scale = display[which];
  if (mode === "spectrum") {
    const rated = varieties.filter(variety => variety[which]).sort((a, b) => a[which] - b[which]);
    return <div className="pv-lens pv-spectrum">{heading(`From ${scale.low.toLocaleLowerCase()} to ${scale.high.toLocaleLowerCase()}`)}<b style={{ background: `linear-gradient(90deg, ${rated.map(variety => variety.swatch).join(", ")})` }} /><ol>{rated.map((variety, index) => <li key={variety.name} style={{ ["--i" as string]: index }}><i style={{ background: variety.swatch }} /><span>{variety.name}</span></li>)}</ol><p><span>{scale.low}</span><span>{scale.high}</span></p></div>;
  }
  if (mode === "map") {
    const rows = valuesOf(varieties, display.map_rows), columns = valuesOf(varieties, display.map_columns);
    return <div className="pv-lens pv-map">{heading("The range at a glance")}<div className="pv-scroll"><table><thead><tr><td />{columns.map(column => <th key={column}>{column}</th>)}</tr></thead><tbody>{rows.map(row => <tr key={row}><th>{row}</th>{columns.map(column => {
      const matches = varieties.filter(variety => variety[axisKey[display.map_rows]] === row && variety[axisKey[display.map_columns]] === column);
      return <td key={column}>{matches.length ? matches.map(variety => <span key={variety.name}><i style={{ background: variety.swatch }} />{variety.name}</span>) : <em>–</em>}</td>;
    })}</tr>)}</tbody></table></div></div>;
  }
  if (mode === "table") return <div className="pv-lens pv-table">{heading("Compare the whole range")}<table><thead><tr><th>Variety</th><th>{display.primary.label}</th><th>From</th></tr></thead><tbody>{varieties.slice(0, 6).map((variety, index) => <tr key={variety.name} style={{ ["--i" as string]: index }}><th><i style={{ background: variety.swatch }} />{variety.name}</th><td><span className="pv-bar">{[1, 2, 3, 4, 5].map(step => <b key={step} className={step <= variety.primary ? "on" : undefined} />)}</span></td><td>{rupees(variety.price)}</td></tr>)}</tbody></table>{varieties.length > 6 && <p className="pv-more">+ {varieties.length - 6} more rows</p>}</div>;
  if (mode === "plot") {
    const placed = varieties.filter(variety => variety.primary && variety.secondary);
    return <div className="pv-lens pv-plot">{heading("Find your spot")}<div className="pv-plot-area">{placed.map((variety, index) => <span key={variety.name} title={variety.name} style={{ left: `${(variety.primary - 0.5) * 20}%`, bottom: `${(variety.secondary - 0.5) * 20}%`, background: variety.swatch, ["--i" as string]: index }} />)}</div><p><span>{display.primary.low}</span><strong>{display.primary.label} →</strong><span>{display.primary.high}</span></p></div>;
  }
  if (mode === "tiles") return <div className="pv-lens pv-tiles">{heading("Every shade of the range")}<ul>{[...varieties].sort((a, b) => (a[which] || 9) - (b[which] || 9)).slice(0, 8).map((variety, index) => <li key={variety.name} style={{ ["--i" as string]: index }}><i style={{ background: variety.swatch }} /><span>{variety.name}</span></li>)}</ul></div>;
  if (mode === "tabs") { const groups = valuesOf(varieties, "variety_group"); return <div className="pv-lens pv-tabs"><div>{groups.map((group, index) => <span key={group} className={index === 0 ? "on" : undefined}>{group} <small>{varieties.filter(variety => variety.group === group).length}</small></span>)}</div></div>; }
  if (mode === "use") { const uses = [...new Set(varieties.flatMap(variety => variety.uses))].slice(0, 7); return <div className="pv-lens pv-use"><h5>{display.title || display.uses_title}</h5><div><span className="on">All {varieties.length}</span>{uses.map(use => <span key={use}>{use}</span>)}</div></div>; }
  return null;
}

/** A miniature, animated storefront family page: what shoppers will see after you save. */
export function StorefrontPreview({ name, localName, introduction, image, lens, display, varieties, storeUrl, slug }: { name: string; localName: string; introduction: string; image: string; lens: FamilyLens; display: FamilyDisplay; varieties: Variety[]; storeUrl: string; slug: string }) {
  const sample = !varieties.length, shown = sample ? exampleVarieties : varieties;
  const mode = resolvedMode(lens, display, shown);
  const src = image ? (image.startsWith("/") ? `${storeUrl}${image}` : image) : "";
  const cards = mode === "tabs" ? shown.filter(variety => variety.group === valuesOf(shown, "variety_group")[0]).slice(0, 3) : shown.slice(0, 3);
  return <div className="sf-preview" aria-label="Storefront preview">
    <div className="sf-chrome" aria-hidden="true"><i /><i /><i /><span>{storeUrl.replace(/^https?:\/\//, "")}/families/{slug || "new-family"}</span></div>
    <div className="sf-page">
      {sample && <p className="sf-sample">Example varieties shown. Add products to this family to see your own.</p>}
      <div className="sf-hero"><div><small>PRODUCT FAMILY</small><h4>{name || "Family name"}</h4>{localName && <p className="sf-local">{localName}</p>}<p className="sf-intro">{introduction || "Your range introduction appears here."}</p><div className="sf-facts"><span><b>{shown.length}</b>varieties</span><span><b>{valuesOf(shown, "variety_group").length || 1}</b>types</span></div></div>{src ? <img src={src} alt="" /> : <span className="sf-noimage">Image</span>}</div>
      <div key={`${mode}-${display.map_rows}-${display.map_columns}-${display.spectrum_scale}`} className="sf-lens-slot"><LensPreview mode={mode} display={display} varieties={shown} /></div>
      {display.show_uses && mode !== "use" && <div className="sf-chips"><span className="on">All</span>{[...new Set(shown.flatMap(variety => variety.uses))].slice(0, 3).map(use => <span key={use}>{use}</span>)}</div>}
      <div className="sf-cards">{cards.map((variety, index) => <div key={`${mode}-${variety.name}`} className="sf-card" style={{ ["--i" as string]: index }}>
        <span className="sf-card-band" style={{ background: variety.swatch }}>{variety.preparation && <em>{variety.preparation}</em>}</span>
        <strong>{variety.name}</strong>
        {variety.primary ? <span className="sf-meter"><small>{display.primary.label}</small>{[1, 2, 3, 4, 5].map(step => <b key={step} className={step <= variety.primary ? "on" : undefined} />)}<small>{word(display.primary, variety.primary)}</small></span> : null}
        <span className="sf-buy"><b>{rupees(variety.price)}</b><em>Add</em></span>
      </div>)}</div>
    </div>
  </div>;
}
