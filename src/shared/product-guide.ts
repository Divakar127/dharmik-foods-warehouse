export type Point = { text: string; source: string; source_url: string };
export type Recipe = { title: string; summary: string; minutes: number | null; serves: number | null; image_url: string; ingredients: string[]; steps: string[] };
export type Video = { title: string; url: string; poster_url: string };
export type PointPart = "benefits" | "effects" | "habits" | "usage" | "avoid";
export type GuidePart = PointPart | "recipes" | "videos";
export type Guide = Record<PointPart, Point[]> & { recipes: Recipe[]; videos: Video[] };
export type GuideState = "none" | "draft" | "review" | "live";
export type GuideRow = { id: number; name: string; brand: string; image_url: string; range: string; status: string; state: GuideState; editing: boolean; filled: Record<GuidePart, number>; updated_at: string | null };
export type GuideDetail = { product: { id: number; name: string; brand: string; image_url: string; category: string; status: string; packs: string[] }; guide: Guide; version: number; state: GuideState; editing: boolean; problems: string[]; history: { action: string; name: string; at: string }[] };

/** The same order and names shoppers see on the store. `most` matches the limits in the backend. */
export const parts: { id: GuidePart; label: string; one: string; hint: string; example?: string; most: number }[] = [
  { id: "benefits", label: "Health benefits", one: "benefit", hint: "What this food offers. Each one needs a source. Don't say it treats, cures or prevents an illness.", example: "A source of plant protein and iron.", most: 8 },
  { id: "effects", label: "What it changes", one: "change", hint: "What people can expect when they eat it regularly. Each one needs a source.", example: "Keeps you full for longer after a meal.", most: 8 },
  { id: "habits", label: "Healthy habits", one: "habit", hint: "Small everyday changes that go well with this food.", example: "Swap one rice meal a week for kollu and vegetables.", most: 8 },
  { id: "usage", label: "How to use", one: "step", hint: "How to prepare it, how much to use and how to keep it.", example: "Soak overnight, then pressure cook for 5 whistles.", most: 8 },
  { id: "avoid", label: "What to avoid", one: "point", hint: "Who should be careful, and what not to do. Mention allergies and when to ask a doctor.", example: "Ask your doctor first if you are on a special diet.", most: 8 },
  { id: "recipes", label: "Recipes", one: "recipe", hint: "Dishes people can cook with it. Each needs ingredients and steps.", most: 12 },
  { id: "videos", label: "Videos", one: "video", hint: "Paste a YouTube link, or a link to an .mp4 or .webm video.", most: 4 },
];
export const needsSource = (part: GuidePart) => part === "benefits" || part === "effects";
export const stateLabels: Record<GuideState, { label: string; tone: string }> = { none: { label: "Not started", tone: "muted" }, draft: { label: "Draft", tone: "warn" }, review: { label: "To review", tone: "info" }, live: { label: "On the store", tone: "ok" } };
