"use client";
import { displayFor, type ProductFamily } from "../shared/families";

type Draft = Record<string, unknown>;
const text = (draft: Draft, key: string) => String(draft[key] ?? "").trim();
const num = (draft: Draft, key: string) => Number(draft[key] || 0);
const rupees = (value: number) => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 2 }).format(value);
const word = (low: string, high: string, level: number) => level <= 2 ? low : level === 3 ? "Medium" : high;
const tones: Record<string, string> = { navy: "#1f3b7a", green: "#2f6b45", amber: "#b7791f" };

function unitPrice(pack: string, price: number) {
  const match = pack.match(/^(\d+(?:\.\d+)?)\s*(kg|g|ml|l)$/i);
  if (!match || !price) return "";
  const amount = Number(match[1]) * (/^(kg|l)$/i.test(match[2]) ? 1000 : 1);
  return `${rupees(price / amount * 100)} / 100 ${/^(ml|l)$/i.test(match[2]) ? "ml" : "g"}`;
}

/** Checks a shopper-facing product needs before it is worth publishing. */
export function publishChecklist(draft: Draft) {
  const family = !!text(draft, "family_slug");
  return [
    { label: "Name", ok: text(draft, "name").length >= 2 },
    { label: "Price", ok: num(draft, "price") > 0 },
    { label: "Pack size", ok: !!text(draft, "pack_size") },
    { label: "Photo", ok: !!text(draft, "image_url"), optional: true },
    { label: "Description (10+ characters)", ok: text(draft, "description").length >= 10 },
    { label: "Ingredients, allergens & storage", ok: !!(text(draft, "ingredients") && text(draft, "allergens") && text(draft, "storage")) },
    ...(family ? [
      { label: "Variety name", ok: !!text(draft, "variety_name") },
      { label: "Swatch colour", ok: !!text(draft, "swatch"), optional: true },
      { label: "Scale levels", ok: num(draft, "flavour_level") > 0 || num(draft, "effort_level") > 0, optional: true },
    ] : []),
    { label: "Stock above zero", ok: num(draft, "stock") > 0, optional: true },
  ];
}

/** A live, storefront-styled card that animates as the product is edited. */
export function ProductPreview({ draft, family, imageSrc }: { draft: Draft; family?: ProductFamily; imageSrc: string }) {
  const display = displayFor(family);
  const name = text(draft, "variety_name") || text(draft, "name") || "Product name";
  const price = num(draft, "price"), was = num(draft, "compare_at_price");
  const discount = draft.show_discount !== false && was > price && price > 0 ? Math.round((1 - price / was) * 100) : 0;
  const stock = num(draft, "stock"), live = text(draft, "status") === "published";
  const soldOut = draft.force_sold_out === true || stock === 0;
  const primary = num(draft, "flavour_level"), secondary = num(draft, "effort_level");
  const uses = text(draft, "best_for").split(/[,/;]/).map(value => value.trim()).filter(Boolean);
  const isFamily = !!text(draft, "family_slug");
  const checks = publishChecklist(draft), required = checks.filter(check => !check.optional), done = required.filter(check => check.ok).length;
  const swatch = text(draft, "swatch") || "#c9b99a";
  return <div className="pp">
    <div className="pp-head"><span><i aria-hidden="true" />How shoppers will see it</span><em className={live ? "is-live" : undefined}>{live ? "Published" : "Draft: hidden from store"}</em></div>
    <div className="pp-stage">
      {isFamily ? <article className="pp-card pp-variety" style={{ ["--swatch" as string]: swatch }}>
        <div className="pp-band">{(text(draft, "preparation") || text(draft, "variety_group")) && <span>{text(draft, "preparation") || text(draft, "variety_group")}</span>}{text(draft, "brand") && <span className="pp-light">{text(draft, "brand")}</span>}<img src={imageSrc} alt="" /></div>
        <div className="pp-body">
          <strong className="pp-name">{name}</strong>
          <p className="pp-desc">{text(draft, "taste_notes") || text(draft, "description") || "What makes this variety different appears here."}</p>
          {(primary || secondary) ? <dl className="pp-meters">{[[display.primary, primary], [display.secondary, secondary]].filter(([, level]) => level).map(([scale, level]) => {
            const s = scale as typeof display.primary, l = level as number;
            return <div key={s.label}><dt>{s.label}</dt><dd><span>{[1, 2, 3, 4, 5].map(step => <i key={step} className={step <= l ? "on" : undefined} />)}</span><small>{word(s.low, s.high, l)}</small></dd></div>;
          })}</dl> : null}
          {uses.length > 0 && <p className="pp-uses"><span>Best for</span> {uses.join(" · ")}</p>}
          <div className="pp-packs"><span className="on">{text(draft, "pack_size") || "Pack size"}</span></div>
          <div className="pp-buy"><div><b key={price} className="pp-price">{price ? rupees(price) : "₹—"}</b>{discount > 0 && <del>{rupees(was)}</del>}<small>{soldOut ? "Sold out" : unitPrice(text(draft, "pack_size"), price) || "In stock"}</small></div><span className={`pp-add${soldOut ? " is-off" : ""}`}>{soldOut ? "Sold out" : "Add +"}</span></div>
        </div>
      </article> : <article className="pp-card pp-product">
        <div className="pp-photo"><img src={imageSrc} alt="" />{discount > 0 && <span className="pp-offer">{discount}% off</span>}{text(draft, "badge_text") && <span className="pp-badge" style={{ background: tones[text(draft, "badge_tone")] || tones.navy }}>{text(draft, "badge_text")}</span>}{soldOut && <span className="pp-soldout">Sold out</span>}</div>
        <div className="pp-body">
          <strong className="pp-name">{name}</strong>
          <small className="pp-pack">{text(draft, "pack_size") || "Pack size"}</small>
          <p className="pp-desc">{text(draft, "description") || "Your product description appears here."}</p>
          <div className="pp-buy"><div><b key={price} className="pp-price">{price ? rupees(price) : "₹—"}</b>{discount > 0 && <del>{rupees(was)}</del>}{draft.show_stock !== false && !soldOut && <small>{stock <= num(draft, "low_stock_threshold") ? `Only ${stock} left` : "In stock"}</small>}</div><span className={`pp-add${soldOut ? " is-off" : ""}`}>{soldOut ? "Sold out" : "Add +"}</span></div>
        </div>
      </article>}
      {!live && <span className="pp-hidden" aria-hidden="true">Not in store yet</span>}
    </div>
    {isFamily && family && <p className="pp-note">Shown on the <strong>{family.name}</strong> page alongside {Math.max(family.variety_count - 1, 0)} other {family.variety_count - 1 === 1 ? "variety" : "varieties"}.</p>}
    <div className="pp-checks">
      <div className="pp-progress"><span>Ready to publish</span><b>{done}/{required.length}</b></div>
      <div className="pp-bar" aria-hidden="true"><i style={{ width: `${(done / required.length) * 100}%` }} /></div>
      <ul>{checks.map(check => <li key={check.label} className={check.ok ? "is-ok" : check.optional ? "is-optional" : "is-missing"}><span aria-hidden="true">{check.ok ? "✓" : check.optional ? "○" : "!"}</span>{check.label}{check.optional && !check.ok && <small>recommended</small>}</li>)}</ul>
    </div>
  </div>;
}
