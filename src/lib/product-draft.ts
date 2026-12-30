import { collections, type Product } from "../shared/catalog";
import type { ProductPoint } from "../shared/product-highlights";
import { isFoodCategory, normalizeCategory } from "../shared/taxonomy";

export const blank = { family_slug: "", variety_name: "", brand: "", preparation: "", taste_notes: "", best_for: "", variety_group: "", swatch: "", flavour_level: 0, effort_level: 0, compare_at_price: "", badge_text: "", badge_tone: "navy" as "navy" | "green" | "amber", show_discount: true, show_stock: true, low_stock_threshold: 10, force_sold_out: false, gallery_images: [] as string[], good_points: [] as ProductPoint[], avoid_points: [] as ProductPoint[], auto_good_points: true, how_to_use: "", search_aliases: [] as string[], sugar_smart: false, glycemic_index: "" as number | "", glycemic_source: "", carbohydrate_g: "", sku: "", name: "", description: "", price: "", category: "" as string, collection: collections[0] as string, pack_size: "", variant_group: "", variant_label: "", ingredients: "", allergens: "", storage: "", origin: "", image_url: "", image_credit: "", image_source: "", stock: 0, location: "A-01", best_before: "", status: "draft" as "draft" | "published", protein_g: "0", fibre_g: "0", sugar_g: "0", nutrition_basis: "per 100 g" };
export type Draft = typeof blank;
export type Key = keyof Draft;

/** Until a category is chosen, the form asks what it would ask about food. */
export const isFood = (category: string) => !category || isFoodCategory(category);

export function draftFrom(product: Product): Draft {
  // Only the editable fields: the rest (id, version, variants, ratings…) is worked out by the server.
  const known = Object.fromEntries(Object.entries(product).filter(([key, value]) => key in blank && value != null)) as Partial<Draft>;
  return { ...blank, ...known, category: normalizeCategory(product.category), collection: isFoodCategory(product.category) ? product.collection : "General essentials" };
}

/** Same product, new size: everything carries over except what belongs to one pack. */
export const packOf = (product: Product): Draft => ({ ...draftFrom(product), sku: "", pack_size: "", variant_label: "", price: "", compare_at_price: "", stock: 0, best_before: "", status: "draft" });
/** Another kind in the same range. */
export function varietyOf(product: Product): Draft {
  const draft = draftFrom(product);
  return { ...draft, sku: "", variant_label: "", ...(draft.family_slug ? { variety_name: "", variant_group: "" } : {}), stock: 0, status: "draft" };
}

const written = (points: ProductPoint[]) => points.filter(point => point.title.trim() || point.detail.trim());
/** What the server expects, with half-typed list entries dropped. */
export const bodyOf = (draft: Draft) => ({
  ...draft,
  compare_at_price: draft.compare_at_price || null, best_before: draft.best_before || null, carbohydrate_g: draft.carbohydrate_g || null,
  glycemic_index: draft.glycemic_index === "" ? null : Number(draft.glycemic_index),
  gallery_images: draft.gallery_images.map(value => value.trim()).filter(Boolean),
  search_aliases: draft.search_aliases.map(value => value.trim()).filter(Boolean),
  good_points: written(draft.good_points), avoid_points: written(draft.avoid_points),
});

/** The first thing that still has to be filled or fixed, in words anyone can act on. */
export function problems(draft: Draft): { key: Key; text: string }[] {
  const found: { key: Key; text: string }[] = [], need = (key: Key, bad: boolean, text: string) => { if (bad) found.push({ key, text }); };
  const has = (key: Key) => !!String(draft[key] ?? "").trim(), price = Number(draft.price);
  const food = isFood(draft.category);
  need("name", String(draft.name).trim().length < 2, "Add the product name");
  need("category", !draft.category, "Choose where it goes in the shop");
  need("variety_name", !!draft.family_slug && !has("variety_name"), "Add the name of this kind");
  need("variant_label", !draft.family_slug && !!draft.variant_group && !draft.variant_label, "Add the option name, or clear the group");
  need("variant_group", !draft.family_slug && !draft.variant_group && !!draft.variant_label, "Add the group, or clear the option name");
  need("pack_size", !has("pack_size"), "Add the pack size");
  need("price", !(price > 0), "Add the price");
  need("compare_at_price", has("compare_at_price") && Number(draft.compare_at_price) <= price, "The old price must be higher than the selling price, or left empty");
  need("stock", !Number.isInteger(Number(draft.stock)) || Number(draft.stock) < 0, "Stock must be a whole number");
  need("description", String(draft.description).trim().length < 10, "Write a line or two about the product");
  need("ingredients", !has("ingredients"), food ? "Add the ingredients" : "Add what it is made of");
  need("allergens", !has("allergens"), food ? "Add the allergy information" : "Add the safety and care information");
  need("storage", !has("storage"), "Add how to store it");
  need("origin", !has("origin"), "Add where it comes from");
  for (const [key, name] of [["good_points", "good point"], ["avoid_points", "warning"]] as const) {
    const titles = written(draft[key]).map(point => point.title.trim().toLowerCase());
    need(key, titles.some(title => title.length < 2), `Give each ${name} a few words, or remove it`);
    need(key, titles.some((title, index) => title.length > 1 && titles.indexOf(title) !== index), `Two of the ${name}s say the same thing`);
  }
  if (food) {
    need("protein_g", Number(draft.protein_g) + Number(draft.fibre_g) + Number(draft.sugar_g) > 100, "Protein, fibre and sugar together cannot be more than 100 g");
    need("carbohydrate_g", has("carbohydrate_g") && Number(draft.sugar_g) > Number(draft.carbohydrate_g), "Sugar cannot be more than the total carbohydrate");
    need("nutrition_basis", !has("nutrition_basis"), "Say what the nutrition values are for, such as per 100 g");
    need("glycemic_source", draft.glycemic_index !== "" && !draft.glycemic_source.startsWith("https://"), "Add the web link that proves the GI value");
  }
  need("location", !has("location"), "Add where it is kept");
  return found;
}
