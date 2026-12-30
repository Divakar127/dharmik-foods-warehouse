import { useId, type ReactNode } from "react";

/*
 * Seasonal and festival looks. Every look follows one system, so they read as one family: a deep panel,
 * one metal, one engraved motif and one woven border, like the zari edge of a silk sari.
 * The storefront and the warehouse keep identical copies of this file, season-logo.tsx and seasons.css;
 * the list of names must match app/store_theme.py in the backend.
 */
export type SeasonId = "default" | "spring" | "summer" | "monsoon" | "autumn" | "winter" | "christmas" | "new-year" | "pongal" | "tamil-new-year" | "deepavali";
export type Look = Exclude<SeasonId, "default">;
export type Season = { id: SeasonId; name: string; kind: "normal" | "season" | "festival"; when: string; look: string; greeting: string; tamil?: string };

export const seasons: readonly Season[] = [
  { id: "default", name: "Normal", kind: "normal", when: "Any time", look: "The everyday Dharmik Foods look", greeting: "" },
  { id: "spring", name: "Spring", kind: "season", when: "February to March", look: "Mulberry and rose gold, with jasmine", greeting: "The spring pantry" },
  { id: "summer", name: "Summer", kind: "season", when: "April to June", look: "Bronze and pale gold, with mango leaves", greeting: "The summer pantry" },
  { id: "monsoon", name: "Monsoon", kind: "season", when: "July to September", look: "Deep teal and silver, with rain ripples", greeting: "The monsoon pantry" },
  { id: "autumn", name: "Autumn", kind: "season", when: "October to November", look: "Rosewood and copper, with ears of millet", greeting: "The harvest pantry" },
  { id: "winter", name: "Winter", kind: "season", when: "December to January", look: "Slate blue and silver, with a frost star", greeting: "The winter pantry" },
  { id: "pongal", name: "Pongal", kind: "festival", when: "Mid January", look: "Paddy green and gold, with a sikku kolam", greeting: "Happy Pongal", tamil: "இனிய பொங்கல் நல்வாழ்த்துகள்" },
  { id: "tamil-new-year", name: "Tamil New Year", kind: "festival", when: "Mid April", look: "Kumkum red and gold, with the maanga motif", greeting: "Happy Tamil New Year", tamil: "இனிய தமிழ்ப் புத்தாண்டு நல்வாழ்த்துகள்" },
  { id: "deepavali", name: "Deepavali", kind: "festival", when: "October or November", look: "Aubergine and gold, with a lotus of light", greeting: "Happy Deepavali", tamil: "இனிய தீபாவளி நல்வாழ்த்துகள்" },
  { id: "christmas", name: "Christmas", kind: "festival", when: "December", look: "Pine green and gold, with fir branches", greeting: "Merry Christmas", tamil: "இனிய கிறிஸ்துமஸ் நல்வாழ்த்துகள்" },
  { id: "new-year", name: "New Year", kind: "festival", when: "31 December to early January", look: "Midnight and gold, with a fan of light", greeting: "Happy New Year", tamil: "இனிய புத்தாண்டு நல்வாழ்த்துகள்" },
];
/** Any name this version doesn't know is shown as the normal look. */
export const seasonOf = (id: unknown): Season => seasons.find(season => season.id === id) ?? seasons[0];

/* ---------- Woven border: one repeat, 14 high, drawn in the look's metal ---------- */
const petal = (x: number, y: number, h: number, w: number) => `M${x} ${y}C${x + w} ${y - h * .35} ${x + w * .7} ${y - h * .75} ${x} ${y - h}C${x - w * .7} ${y - h * .75} ${x - w} ${y - h * .35} ${x} ${y}Z`;
const weaves: Record<Look, { width: number; art: ReactNode }> = {
  spring: { width: 28, art: <>{[0, 72, 144, 216, 288].map(k => <path key={k} d={petal(8, 6.7, 3.9, 1.9)} transform={`rotate(${k} 8 7)`}/>)}<path d="M18 7Q21 4 25 7Q21 10 18 7Z"/></> },
  summer: { width: 24, art: <><path d={petal(6, 12, 10, 2.8)}/><path d={petal(0, 0, 9, 2.4)} transform="translate(6 12) rotate(-52)"/><path d={petal(0, 0, 9, 2.4)} transform="translate(6 12) rotate(52)"/><circle cx="18" cy="7" r="1.2"/></> },
  monsoon: { width: 18, art: <path d="M0 8.5C4.5 8.5 4.5 4 9 4S13.5 8.5 18 8.5M0 11C4.5 11 4.5 6.5 9 6.5S13.5 11 18 11" fill="none" stroke="currentColor" strokeWidth="1"/> },
  autumn: { width: 26, art: <><path d="M2 7H24" stroke="currentColor" strokeWidth=".8"/>{[6, 11, 16, 21].map(x => <g key={x}><path d={`M${x} 6.6Q${x - 1} 3.5 ${x - 4} 3Q${x - 4} 6 ${x} 6.6Z`}/><path d={`M${x} 7.4Q${x - 1} 10.5 ${x - 4} 11Q${x - 4} 8 ${x} 7.4Z`}/></g>)}</> },
  winter: { width: 24, art: <><path d="M8 2.5V11.5M4.1 4.75L11.9 9.25M4.1 9.25L11.9 4.75" stroke="currentColor" strokeWidth="1"/><path d="M20 5L22 7L20 9L18 7Z"/></> },
  christmas: { width: 26, art: <><path d="M2 7H18M5 7L3 3.8M5 7L3 10.2M9 7L7 3.5M9 7L7 10.5M13 7L11 3.5M13 7L11 10.5M17 7L15 3.8M17 7L15 10.2" stroke="currentColor" strokeWidth=".9"/><circle cx="22" cy="7" r="1.7"/></> },
  "new-year": { width: 20, art: <path d="M10 11.5V3M10 11.5L6 4M10 11.5L14 4M10 11.5L2.5 6.5M10 11.5L17.5 6.5" stroke="currentColor" strokeWidth=".9"/> },
  pongal: { width: 16, art: <><path d="M0 7C4 1 4 1 8 7S12 13 16 7M0 7C4 13 4 13 8 7S12 1 16 7" fill="none" stroke="currentColor" strokeWidth="1"/><circle cx="4" cy="7" r="1"/><circle cx="12" cy="7" r="1"/></> },
  "tamil-new-year": { width: 22, art: <><path d="M4 9.5C4 12 9.5 12 9.5 8.2C9.5 5.5 7 5.5 7.5 2.5C4.5 4 4 7 4 9.5Z"/><circle cx="16" cy="7" r="1.3"/><circle cx="16" cy="3.6" r=".8"/><circle cx="16" cy="10.4" r=".8"/></> },
  deepavali: { width: 22, art: <><path d={petal(11, 11.5, 9, 2.4)}/><path d={petal(11, 11.5, 7.6, 1.9)} transform="rotate(-38 11 11.5)"/><path d={petal(11, 11.5, 7.6, 1.9)} transform="rotate(38 11 11.5)"/><circle cx="0" cy="7" r="1.2"/><circle cx="22" cy="7" r="1.2"/></> },
};
/** The border under the header. */
export function Garland({ season }: { season: SeasonId }) {
  const id = useId();
  if (season === "default") return null;
  const { width, art } = weaves[season];
  return <svg className="season-border" width="100%" height="20" aria-hidden="true" focusable="false"><defs><pattern id={id} width={width} height="14" y="3" patternUnits="userSpaceOnUse">{art}</pattern></defs>
    <rect width="100%" height="20" className="season-border-silk"/><rect y="3" width="100%" height="14" fill={`url(#${id})`}/><path d="M0 1.5H9999M0 18.5H9999" stroke="currentColor" strokeWidth="1"/></svg>;
}
