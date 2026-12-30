import type { HighlightIcon } from "./highlight-icon";
import { isFoodCategory } from "./taxonomy";

/* What a product page highlights: points staff wrote, then points read from the label.
   This file is the same in the storefront and the warehouse, so the warehouse preview shows what shoppers get. */

/** Written by staff in the warehouse, or by a connected app. */
export type ProductPoint = { icon: HighlightIcon; title: string; detail: string };
/** `short` sits under the round icon near the price; `title` and `detail` fill the fuller list below it. */
export type Highlight = { id: string; icon: HighlightIcon; short: string; title: string; detail: string };
type Facts = { name: string; description: string; category: string; allergens: string; nutrition_basis: string; protein_g: string; fibre_g: string; sugar_g: string;
  good_points?: ProductPoint[]; avoid_points?: ProductPoint[]; auto_good_points?: boolean; how_to_use?: string };

const sentences = (text: string) => (text || "").replace(/\s+/g, " ").trim().split(/(?<=[.!?])\s+(?=[A-Z0-9])/).filter(Boolean);
const listed = (words: string[]) => words.length < 2 ? words.join("") : `${words.slice(0, -1).join(", ")} and ${words[words.length - 1]}`;
const stop = (text: string) => /[.!?]$/.test(text) ? text : `${text}.`;

/** A nutrient per 100 g, or null when the pack doesn't tell us. A stored 0 often means "not known", so it is never used. */
function nutrient(product: Facts, value: string | null | undefined, word: string) {
  const amount = Number(value), basis = product.nutrition_basis || "";
  if (!(amount > 0) || !/^per 100 g\b/i.test(basis)) return null;
  if (/nutrition[^.]*must be verified/i.test(product.description)) return null;
  const notes = basis.split(/[(),;]/).slice(1);
  return notes.some(note => new RegExp(word, "i").test(note) && /see pack|confirmed|not printed|not known/i.test(note)) ? null : amount;
}

/* Limits follow the Indian (FSSAI) rules for claims on solid food: protein against a 60 g day, fibre 3 g / 6 g, sugar 5 g. */
const PROTEIN = { high: 12, source: 6 }, FIBRE = { high: 6, source: 3 }, LOW_SUGAR = 5, MUCH_SUGAR = 22.5;
// Used a spoonful at a time, so figures per 100 g would promise more than a serving gives.
const BY_THE_SPOON = ["Spices", "Pickles, jams & sauces"];

/** Good points already stated on the pack or in our own description. Add a phrase here to give it an icon. */
const STATED: { id: string; icon: HighlightIcon; match: RegExp; short: string; detail: string }[] = [
  { id: "sprouted", icon: "sprout", match: /\bsprouted\b/i, short: "Sprouted grain", detail: "Made with grain that is sprouted first." },
  { id: "pressed", icon: "press", match: /\b(?:cold|wood) pressed\b(?! oils range)/i, short: "Cold pressed", detail: "Pressed the traditional way." },
  { id: "single-origin", icon: "origin", match: /\bsingle origin and unblended\b/i, short: "Single origin", detail: "From one place, and not blended." },
  { id: "single-flower", icon: "flower", match: /\bsingle-flower honey\b/i, short: "Single flower", detail: "Gathered mainly from one kind of blossom." },
  { id: "nothing-added", icon: "pure", match: /\bno added flavour or sugar\b/i, short: "Nothing added", detail: "No added flavour or sugar." },
  { id: "no-colour", icon: "pure", match: /\bno added colour\b/i, short: "No added colour", detail: "Made without added colour." },
  { id: "no-maida", icon: "wheat", match: /\bno maida\b/i, short: "No maida", detail: "100% atta, with no refined flour." },
  { id: "unpolished", icon: "fibre", match: /\bunpolished\b/i, short: "Unpolished", detail: "The outer bran layer is kept." },
  { id: "ready", icon: "ready", match: /\bready[ -]to[ -](?:eat|snack)\b/i, short: "Ready to eat", detail: "No cooking needed." },
];

/** Good points the label already proves. */
export function labelGoodPoints(product: Facts): Highlight[] {
  if (!isFoodCategory(product.category)) return [];
  const found: Highlight[] = [];
  if (!BY_THE_SPOON.includes(product.category)) {
    const protein = nutrient(product, product.protein_g, "protein"), fibre = nutrient(product, product.fibre_g, "fibre"), sugar = nutrient(product, product.sugar_g, "sugar");
    if (protein && protein >= PROTEIN.source) { const title = protein >= PROTEIN.high ? "High protein" : "Source of protein"; found.push({ id: "protein", icon: "protein", short: title, title, detail: `${protein} g of protein in every 100 g.` }); }
    if (fibre && fibre >= FIBRE.source) { const title = fibre >= FIBRE.high ? "High fibre" : "Source of fibre"; found.push({ id: "fibre", icon: "fibre", short: title, title, detail: `${fibre} g of dietary fibre in every 100 g.` }); }
    if (sugar && sugar <= LOW_SUGAR) found.push({ id: "low-sugar", icon: "sugar", short: "Low sugar", title: "Low sugar", detail: `${/less than/i.test(product.nutrition_basis) ? "Under " : ""}${sugar} g of sugar in every 100 g.` });
  }
  const text = `${product.name}. ${product.description}`;
  for (const { match, ...point } of STATED) if (match.test(text)) found.push({ ...point, title: point.short });
  return found;
}

const ALLERGENS: { word: string; match: RegExp; icon?: HighlightIcon }[] = [
  { word: "wheat", match: /\bwheat\b/i, icon: "wheat" }, { word: "barley", match: /\bbarley\b/i, icon: "wheat" }, { word: "oats", match: /\boats?\b/i, icon: "wheat" },
  { word: "peanut", match: /\b(?:peanuts?|groundnuts?)\b/i, icon: "nut" }, { word: "tree nuts", match: /\btree nuts?\b/i, icon: "nut" }, { word: "sesame", match: /\bsesame\b/i },
  { word: "mustard", match: /\bmustard\b/i }, { word: "soya", match: /\bsoya?\b/i }, { word: "milk", match: /\b(?:milk|dairy)\b/i }, { word: "egg", match: /\beggs?\b/i, icon: "egg" },
  { word: "fish", match: /\bfish\b/i }, { word: "coconut", match: /\bcoconut\b/i, icon: "nut" },
];
const BABIES = /\b(?:babies|infants)\b[^.]*\b12 months\b/i;

/** Warnings the label already gives, most serious first. Says nothing when the pack declares nothing; that is not a promise it is allergen-free. */
export function labelCarePoints(product: Facts): Highlight[] {
  if (!isFoodCategory(product.category)) return [];
  const found: Highlight[] = [], lines = sentences(product.allergens);
  if (BABIES.test(`${product.allergens} ${product.description}`)) found.push({ id: "babies", icon: "baby", short: "Not for babies", title: "Not for newborns and babies", detail: "Do not give to babies below 12 months." });
  const contains = lines.filter(line => /^contains\b/i.test(line) && !/^contains honey\b/i.test(line));
  if (contains.length) {
    const hits = ALLERGENS.filter(item => contains.some(line => item.match.test(line)));
    const words = hits.map(item => item.word);
    found.push({ id: "allergens", icon: hits[0]?.icon || "allergen", short: words.length ? `Contains ${listed(words)}` : "Contains allergens", title: "Avoid if you are allergic", detail: contains.map(stop).join(" ") });
  }
  const traces = lines.filter(line => /\bmay contain\b|\bfacility\b/i.test(line));
  if (traces.length) found.push({ id: "traces", icon: "traces", short: "May contain traces", title: "May contain traces", detail: traces.map(stop).join(" ") });
  if (/not yet confirmed|to be confirmed|not printed/i.test(product.allergens)) found.push({ id: "ask", icon: "ask", short: "Allergens: ask us", title: "Allergens not confirmed yet", detail: `${stop(product.allergens)}${/ask us/i.test(product.allergens) ? "" : " If you have a food allergy, please ask us before buying."}` });
  const sugar = nutrient(product, product.sugar_g, "sugar");
  if (sugar && sugar > MUCH_SUGAR) found.push({ id: "sugar", icon: "sugar", short: "High in sugar", title: "Go easy if you watch your sugar", detail: `${sugar} g of sugar in every 100 g. Enjoy a little at a time.` });
  return found;
}

// These icons each stand for one fact, so a point staff wrote with the same icon replaces the automatic one.
const ONE_FACT: HighlightIcon[] = ["protein", "fibre", "baby", "ready", "sprout", "press", "origin", "flower"];
function together(written: ProductPoint[] | undefined, label: Highlight[]) {
  const own = (written || []).filter(point => point.title.trim()).map((point, index): Highlight => ({ id: `own-${index}`, icon: point.icon, short: point.title, title: point.title, detail: point.detail || "" }));
  return [...own, ...label.filter(point => !own.some(mine => mine.title.toLowerCase() === point.title.toLowerCase() || (mine.icon === point.icon && ONE_FACT.includes(point.icon))))];
}
export const goodPoints = (product: Facts) => together(product.good_points, product.auto_good_points === false ? [] : labelGoodPoints(product));
/** Label warnings always show, whatever staff wrote. The baby warning comes first. */
export const carePoints = (product: Facts) => together(product.avoid_points, labelCarePoints(product)).sort((a, b) => Number(b.icon === "baby") - Number(a.icon === "baby"));

/** The few that fit beside the price: warnings are never the ones left out. */
export function topHighlights(good: Highlight[], care: Highlight[], most = 4) {
  const warnings = care.slice(0, most - Math.min(good.length, 1));
  return { good: good.slice(0, most - warnings.length), care: warnings };
}

const USE = /^(?:use|eat|add|soak|wash|cook|boil|stir|mix|rinse|toast|moisten|knead|pressure cook|serve|simmer|spread|sprinkle|spoon|take|toss|saute|snack|nibble|crush|dissolve|sweeten|melt|make a|good (?:with|in)|ready to)\b|\bsoak before cooking\b/i;
const PACK = /^(?:made|packed|repacked|manufactured|marketed)\b|^(?:\d+(?:\.\d+)? ?(?:g|kg|ml|litre)\b)|^single origin and unblended, in a/i;

/** Splits one long description into what it is, how to use it, and the pack. Every sentence is kept; only the baby warning moves, to its own highlight. */
export function describe(product: Facts) {
  const parts = { about: [] as string[], use: [] as string[], pack: [] as string[] };
  for (const line of sentences(product.description)) {
    if (BABIES.test(line)) continue;
    (PACK.test(line) ? parts.pack : USE.test(line) ? parts.use : parts.about).push(line);
  }
  const written = product.how_to_use?.trim();
  if (!parts.about.length) return { about: product.description, use: written || "", pack: "" };
  // Once staff write directions, the description is left as they wrote it.
  if (written) return { about: [...parts.about, ...parts.use].join(" "), use: written, pack: parts.pack.join(" ") };
  return { about: parts.about.join(" "), use: parts.use.join(" "), pack: parts.pack.join(" ") };
}
