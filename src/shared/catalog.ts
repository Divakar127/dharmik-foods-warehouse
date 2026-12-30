export { categories, categoryGroups, departmentFor, isFoodCategory, normalizeCategory } from "./taxonomy";
export const collections = ["Everyday nourishment", "Mindful sugar", "Hydration", "Balanced eating", "High in fibre, low in sugar", "General essentials"] as const;
export type Product = {
  family_slug?:string; variety_name?:string; brand?:string; preparation?:string; taste_notes?:string; best_for?:string; variety_group?:string; swatch?:string; flavour_level?:number; effort_level?:number;
  variant_group?: string; variant_label?: string; variants?: Product[];
  compare_at_price?: string | null; badge_text?: string; badge_tone?: "navy" | "green" | "amber"; show_discount?: boolean; show_stock?: boolean; low_stock_threshold?: number; force_sold_out?: boolean; discount_percent?: number;
  id: number; version: number; sku: string; name: string; description: string; price: string; currency: string;
  category: string; collection: string; pack_size: string; ingredients: string; allergens: string;
  storage: string; origin: string; image_url: string; image_credit?: string; image_source?: string; stock: number; location: string;
  best_before: string | null; status: "draft" | "published"; available: boolean;
  protein_g: string; fibre_g: string; sugar_g: string; nutrition_basis: string;
  good_points?: import("./product-highlights").ProductPoint[]; avoid_points?: import("./product-highlights").ProductPoint[]; auto_good_points?: boolean; how_to_use?: string;
  gallery_images?: string[]; search_aliases?: string[]; sugar_smart?: boolean; glycemic_index?: number | null; glycemic_source?: string; carbohydrate_g?: string | null;
};
export type ProductPage = { items: Product[]; total: number; page: number; page_size: number; search_suggestions?: string[] };
export const money = (price: string) => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 2 }).format(Number(price));
export const imageFor = (p: Product) => p.image_url || "/food/placeholder.svg";

export type AboutContent = {
 eyebrow: string; title: string; intro: string; definition_title: string; definition: string;
 story_title: string; story_paragraphs: string[]; why_title: string; why_intro: string;
 reasons: { title: string; text: string }[]; approach_title: string;
 approach: { title: string; text: string }[]; promise_title: string; promise: string;
 closing_title: string; closing_text: string; sources: { label: string; url: string }[];
};
