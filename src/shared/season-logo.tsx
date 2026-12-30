import { useId, type CSSProperties, type ReactNode } from "react";
import type { Look } from "./seasons";

/*
 * The logo, stamped in the look's metal on its panel, with one engraved motif behind it.
 * The mark and letters always come from the real logo file: the metal is laid over that shape, never redrawn.
 * The logo is only about 150 px wide in the header, so a motif is a few firm lines, kept to the right and quiet.
 * The storefront and the warehouse keep identical copies of this file; colours and motion are in seasons.css.
 */
const round = (value: number) => Math.round(value * 10) / 10;
const ring = (count: number, from = 0, to = 360) => Array.from({ length: count }, (_, i) => round(from + ((to - from) / count) * i));
const petal = (inner: number, outer: number, w: number) => { const h = outer - inner; return `M0 ${-inner}C${round(w)} ${round(-inner - h * .3)} ${round(w * .85)} ${round(-inner - h * .7)} 0 ${-outer}C${round(-w * .85)} ${round(-inner - h * .7)} ${round(-w)} ${round(-inner - h * .3)} 0 ${-inner}Z`; };
const Petals = ({ n, inner, outer, w, turn = 0 }: { n: number; inner: number; outer: number; w: number; turn?: number }) => <>{ring(n).map(k => <path key={k} d={petal(inner, outer, w)} transform={`rotate(${k + turn})`}/>)}</>;
const At = ({ x, y, r = 0, s = 1, children }: { x: number; y: number; r?: number; s?: number; children: ReactNode }) => <g transform={`translate(${x} ${y}) rotate(${r}) scale(${s})`}>{children}</g>;

const Jasmine = () => <><Petals n={5} inner={12} outer={104} w={44}/><Petals n={5} inner={18} outer={62} w={12}/><circle r="10"/></>;
/** A mango leaf with its veins, hanging down from (0, 0). */
const Leaf = ({ size }: { size: number }) => { const w = size * .2; return <><path d={`M0 0C${round(w * 1.3)} ${round(size * .25)} ${round(w * 1.1)} ${round(size * .7)} 0 ${size}C${round(-w * 1.1)} ${round(size * .7)} ${round(-w * 1.3)} ${round(size * .25)} 0 0ZM0 0V${size}`}/>{[.24, .4, .56, .7].map(t => <path key={t} d={`M0 ${round(size * t)}L${round(w * (1.1 - t * .7))} ${round(size * (t + .1))}M0 ${round(size * t)}L${round(-w * (1.1 - t * .7))} ${round(size * (t + .1))}`}/>)}</>; };
/** An ear of millet, growing up from (0, 0). */
const Millet = () => <><path d="M0 0C-6 -90 2 -190 34 -300"/>{ring(9, 0, 9).map(i => { const t = i / 9, x = round(34 * t * t - 2), y = round(-96 - 204 * t), z = 1 - t * .35; return <g key={i} transform={`translate(${x} ${y}) rotate(${round(4 + t * 14)}) scale(${round(z)})`}><path d="M0 0C10 -12 30 -20 46 -44C22 -42 2 -28 0 0Z"/><path d="M0 0C-10 -12 -30 -20 -46 -44C-22 -42 -2 -28 0 0Z"/></g>; })}</>;
/** A fir branch, growing up from (0, 0). */
const Fir = () => <><path d="M0 0C6 -100 -4 -200 -26 -310"/>{ring(13, 0, 13).map(i => { const t = i / 13, x = round(3 - 29 * t * t), y = round(-24 - 270 * t), l = round(82 * (1 - t * .55)); return <path key={i} d={`M${x} ${y}l${l} ${round(-l * .62)}M${x} ${y}l${-l} ${round(-l * .62)}`}/>; })}</>;
const Maanga = () => <><path d="M-70 40C-70 118 70 126 74 26C76 -40 14 -44 26 -118C-40 -86 -70 -30 -70 40Z"/><path d="M-44 40C-44 88 46 94 48 28C50 -14 4 -26 4 -66C-30 -36 -44 0 -44 40Z"/><path d="M-18 42C-18 62 22 62 22 34C22 14 2 10 -2 -8C-14 10 -18 26 -18 42Z"/>{ring(9, 25, 268).map(k => <circle key={k} cx="0" cy="92" r="5" transform={`translate(2 34) rotate(${k - 115})`}/>)}</>;
/** Two waves that cross between the dots, repeated both ways: the loops of a sikku kolam. */
const Kolam = () => { const g = 74, wave = (n: number, flip: number) => `M0 0${ring(n, 0, n).map(i => `q${g / 2} ${(i % 2 ? -1 : 1) * flip * g * .72} ${g} 0`).join("")}`; const cells = ring(6, 0, 6); return <>{cells.map(i => <g key={i}><path d={wave(6, 1)} transform={`translate(0 ${i * g})`}/><path d={wave(6, -1)} transform={`translate(0 ${i * g})`}/><path d={wave(6, 1)} transform={`translate(${i * g} 0) rotate(90)`}/><path d={wave(6, -1)} transform={`translate(${i * g} 0) rotate(90)`}/></g>)}{cells.flatMap(i => cells.map(j => <circle key={`${i}-${j}`} cx={(i + .5) * g} cy={j * g} r="5" className="is-solid"/>))}</>; };

const motifs: Record<Look, ReactNode> = {
  spring: <><At x={840} y={262} r={-12}><Jasmine/></At><At x={676} y={330} r={20} s={.7}><Jasmine/></At><At x={926} y={64} r={8} s={.62}><Jasmine/></At></>,
  summer: <><At x={900} y={-26} r={0}>{[14, 40, 66, 92].map((k, i) => <g key={k} transform={`rotate(${k})`}><Leaf size={[250, 290, 270, 210][i]}/></g>)}</At><At x={610} y={372}>{[200, 226].map((k, i) => <g key={k} transform={`rotate(${k})`}><Leaf size={[190, 160][i]}/></g>)}</At></>,
  monsoon: <>{[[812, 224, 1], [560, 330, .8], [960, 40, .7]].map(([x, y, s]) => <g key={x}>{[24, 62, 104, 150, 200].map(r => <ellipse key={r} cx={x} cy={y} rx={round(r * s * 1.25)} ry={round(r * s * .62)}/>)}</g>)}</>,
  autumn: <><At x={770} y={400} r={4}><Millet/></At><At x={870} y={380} r={14}><Millet/></At><At x={650} y={430} r={-8}><Millet/></At></>,
  winter: <At x={824} y={176}>{ring(6).map(k => <g key={k} transform={`rotate(${k})`}><path d="M0 0V-206M0 -64L34 -98M0 -64L-34 -98M0 -108L46 -154M0 -108L-46 -154M0 -154L26 -180M0 -154L-26 -180"/><path d={petal(0, 54, 15)} transform="rotate(30)"/></g>)}</At>,
  christmas: <><At x={948} y={330} r={-34}><Fir/></At><At x={800} y={390} r={-6}><Fir/></At><At x={1000} y={170} r={-62}><Fir/></At></>,
  "new-year": <At x={800} y={344}>{ring(37, -92.5, 92.5).map((k, i) => <g key={k} transform={`rotate(${k})`}><path d={`M0 -60V${[-318, -210, -268, -210][i % 4]}`}/><circle cy={[-330, -222, -280, -222][i % 4]} r={i % 4 ? 5 : 7} className="is-solid"/></g>)}<circle r="48"/></At>,
  pongal: <At x={712} y={-22} r={0}><Kolam/></At>,
  "tamil-new-year": <><At x={846} y={196} r={10} s={1.15}><Maanga/></At><At x={640} y={300} r={-14} s={.72}><Maanga/></At></>,
  deepavali: <At x={816} y={330}><circle r="34"/><Petals n={16} inner={42} outer={122} w={18}/><Petals n={16} inner={96} outer={196} w={26} turn={11.25}/><Petals n={16} inner={160} outer={274} w={34}/>{ring(32, 5.6, 365.6).map(k => <circle key={k} cy="-292" r="5" className="is-solid" transform={`rotate(${k})`}/>)}</At>,
};

/** Wraps the logo image. Give it the cut-out version (…-cut-640.webp) as its child, and the same file as `art`. */
export function SeasonLogo({ season, art, children }: { season: Look; art: string; children: ReactNode }) {
  const id = useId();
  return <span className="season-logo" data-look={season} style={{ "--art": `url("${art}")` } as CSSProperties}>
    <svg viewBox="0 0 960 320" preserveAspectRatio="none" aria-hidden="true" focusable="false"><defs><linearGradient id={`${id}f`}><stop offset=".34" stopColor="#000"/><stop offset=".98" stopColor="#fff"/></linearGradient><mask id={`${id}m`} maskUnits="userSpaceOnUse" x="0" y="0" width="960" height="320"><path d="M0 0H960V320H0Z" fill={`url(#${id}f)`}/></mask></defs>
      <g mask={`url(#${id}m)`}><g className="season-engraving">{motifs[season]}</g></g><rect className="season-frame" x="13" y="13" width="934" height="294" rx="17"/></svg>
    {children}
    <span className="season-foil" aria-hidden="true"/>
  </span>;
}
