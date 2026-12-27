import { useId, type ReactNode } from "react";

/*
 * Seasonal and festival looks. The storefront and the warehouse keep identical copies of this file and
 * seasons.css; the list of names must match app/store_theme.py in the backend.
 */
export type SeasonId = "default" | "spring" | "summer" | "monsoon" | "autumn" | "winter" | "christmas" | "new-year" | "pongal" | "tamil-new-year" | "deepavali";
export type Season = { id: SeasonId; name: string; kind: "normal" | "season" | "festival"; when: string; look: string; greeting: string; tamil?: string };

export const seasons: readonly Season[] = [
  { id: "default", name: "Normal", kind: "normal", when: "Any time", look: "The everyday Dharmik Foods look", greeting: "" },
  { id: "spring", name: "Spring", kind: "season", when: "February to March", look: "Bougainvillea pink with blossoms", greeting: "Spring is here. Fresh starts for your kitchen." },
  { id: "summer", name: "Summer", kind: "season", when: "April to June", look: "Mango gold with a bright sun", greeting: "Long, sunny days. Easy summer kitchens." },
  { id: "monsoon", name: "Monsoon", kind: "season", when: "July to September", look: "Rain-washed teal with an umbrella", greeting: "Rainy days and warm kitchens." },
  { id: "autumn", name: "Autumn", kind: "season", when: "October to November", look: "Warm rust with turning leaves", greeting: "Cooler evenings. Fuller kitchens." },
  { id: "winter", name: "Winter", kind: "season", when: "December to January", look: "Misty blue with a woollen cap", greeting: "Misty mornings and warm kitchens." },
  { id: "pongal", name: "Pongal", kind: "festival", when: "Mid January", look: "Sugarcane, turmeric and the Pongal pot", greeting: "Happy Pongal", tamil: "இனிய பொங்கல் நல்வாழ்த்துகள்" },
  { id: "tamil-new-year", name: "Tamil New Year", kind: "festival", when: "Mid April", look: "Kumkum red with mango leaves", greeting: "Happy Tamil New Year", tamil: "இனிய தமிழ்ப் புத்தாண்டு நல்வாழ்த்துகள்" },
  { id: "deepavali", name: "Deepavali", kind: "festival", when: "October or November", look: "Festive purple lit by diyas", greeting: "Happy Deepavali", tamil: "இனிய தீபாவளி நல்வாழ்த்துகள்" },
  { id: "christmas", name: "Christmas", kind: "festival", when: "December", look: "Red and pine green with snow", greeting: "Merry Christmas", tamil: "இனிய கிறிஸ்துமஸ் நல்வாழ்த்துகள்" },
  { id: "new-year", name: "New Year", kind: "festival", when: "31 December to early January", look: "Midnight blue and gold fireworks", greeting: "Happy New Year", tamil: "இனிய புத்தாண்டு நல்வாழ்த்துகள்" },
];
/** Any name this version doesn't know is shown as the normal look. */
export const seasonOf = (id: unknown): Season => seasons.find(season => season.id === id) ?? seasons[0];

/* ---------- Drawing pieces ---------- */
const turn = (count: number) => Array.from({ length: count }, (_, i) => (360 / count) * i);
function Flower({ x, y, r, fill, heart = "#ffd75e", petals = 5 }: { x: number; y: number; r: number; fill: string; heart?: string; petals?: number }) {
  return <g transform={`translate(${x} ${y})`}>{turn(petals).map(angle => <ellipse key={angle} cy={-r * .56} rx={r * (petals > 6 ? .28 : .4)} ry={r * .5} fill={fill} transform={`rotate(${angle})`}/>)}<circle r={r * .27} fill={heart}/></g>;
}
/** A marigold: two rings of short petals. */
function Marigold({ x, y, r, fill = "#f59a13", inner = "#ffc83d" }: { x: number; y: number; r: number; fill?: string; inner?: string }) {
  return <g transform={`translate(${x} ${y})`}>{turn(8).map(angle => <circle key={angle} cy={-r * .62} r={r * .38} fill={fill} transform={`rotate(${angle})`}/>)}<circle r={r * .62} fill={inner}/><circle r={r * .3} fill={fill}/></g>;
}
/** A leaf growing from its stem at (x, y); 0 degrees points straight down. */
function Leaf({ x, y, size, angle = 0, fill, vein = "#ffffff70", wide = .24 }: { x: number; y: number; size: number; angle?: number; fill: string; vein?: string; wide?: number }) {
  const w = size * wide;
  return <g transform={`translate(${x} ${y}) rotate(${angle})`}><path d={`M0 0C${w * 1.5} ${size * .25} ${w * 1.3} ${size * .7} 0 ${size}C${-w * 1.3} ${size * .7} ${-w * 1.5} ${size * .25} 0 0Z`} fill={fill}/><path d={`M0 ${size * .08}V${size * .84}`} stroke={vein} strokeWidth={Math.max(size * .035, .7)} strokeLinecap="round"/></g>;
}
function Spark({ x, y, r, fill = "#ffe28a" }: { x: number; y: number; r: number; fill?: string }) {
  const k = r * .16;
  return <path transform={`translate(${x} ${y})`} fill={fill} d={`M0 ${-r}Q${k} ${-k} ${r} 0Q${k} ${k} 0 ${r}Q${-k} ${k} ${-r} 0Q${-k} ${-k} 0 ${-r}Z`}/>;
}
/** An oil lamp, 100 units wide, standing on y. */
function Diya({ x, y, scale = 1 }: { x: number; y: number; scale?: number }) {
  return <g transform={`translate(${x} ${y}) scale(${scale})`}>
    <circle cy="-66" r="44" fill="#ffb52e" opacity=".28"/>
    <path className="season-flame" d="M0 -104C20 -78 24 -64 17 -50C11 -40 -11 -40 -17 -50C-24 -64 -16 -78 0 -104Z" fill="#ff9d1c"/><path d="M0 -80C9 -66 11 -58 7 -50C3 -45 -3 -45 -7 -50C-11 -58 -8 -66 0 -80Z" fill="#fff1b0"/>
    <path d="M-52 -40C-30 -30 30 -30 52 -40C48 -12 26 0 0 0C-26 0 -48 -12 -52 -40Z" fill="#c4511d"/><path d="M-52 -40C-30 -30 30 -30 52 -40C30 -48 -30 -48 -52 -40Z" fill="#8a3110"/>
    <path d="M-36 -20C-16 -11 16 -11 36 -20" fill="none" stroke="#ffcf5a" strokeWidth="5" strokeLinecap="round" strokeDasharray="1 11"/>
  </g>;
}
function Burst({ x, y, r, colours }: { x: number; y: number; r: number; colours: [string, string] }) {
  return <g transform={`translate(${x} ${y})`} strokeLinecap="round">{turn(12).map((angle, i) => <g key={angle} transform={`rotate(${angle})`}><path d={`M0 ${-r * .32}V${-r * (i % 2 ? .68 : .86)}`} stroke={colours[i % 2]} strokeWidth={r * .1}/><circle cy={-r * (i % 2 ? .86 : 1.08)} r={r * .07} fill={colours[i % 2]}/></g>)}<circle r={r * .13} fill="#fff"/></g>;
}

/* ---------- Logo dressing ----------
 * Drawn over the 960 x 320 logo image. It sits around the mark and the letters, never across them. */
const dressing: Record<Exclude<SeasonId, "default">, ReactNode> = {
  spring: <>
    <path d="M-22 128C-6 60 40 14 128 2S300 6 344 -14" fill="none" stroke="#7b5236" strokeWidth="9" strokeLinecap="round"/>
    <Leaf x={70} y={20} size={52} angle={-35} fill="#8fcf52"/><Leaf x={214} y={0} size={50} angle={-28} fill="#8fcf52"/><Leaf x={330} y={-10} size={46} angle={-70} fill="#8fcf52"/>
    <Flower x={14} y={52} r={46} fill="#ff8fc0"/><Flower x={132} y={2} r={40} fill="#ffb6d5"/><Flower x={272} y={-4} r={34} fill="#ff8fc0"/>
    <Leaf x={908} y={282} size={64} angle={120} fill="#8fcf52"/><Flower x={916} y={272} r={52} fill="#ffb6d5"/><Flower x={858} y={300} r={32} fill="#ff8fc0"/>
  </>,
  summer: <>
    <g transform="translate(922 8)">{turn(12).map((angle, i) => <path key={angle} d={i % 2 ? "M-9 -58L0 -88L9 -58Z" : "M-11 -58L0 -102L11 -58Z"} fill="#ffb21f" transform={`rotate(${angle})`}/>)}<circle r="52" fill="#ffd23f"/><circle r="38" fill="#ffe27a"/></g>
    <Leaf x={34} y={262} size={92} angle={205} fill="#3f9b45"/><Leaf x={38} y={262} size={80} angle={150} fill="#57b356"/>
    <path d="M36 250C74 246 92 276 78 306C66 334 26 340 4 318C-18 296 -6 254 36 250Z" fill="#ffb326"/><path d="M36 250C74 246 92 276 78 306C70 324 50 332 32 330C62 312 66 276 36 250Z" fill="#ff8a2a" opacity=".75"/>
  </>,
  monsoon: <>
    <g transform="translate(178 44) scale(.82) translate(-178 -44)"><path d="M178 -66V-78" stroke="#ffd34d" strokeWidth="11" strokeLinecap="round"/>
    <path d="M36 44C40 -26 100 -68 178 -68S316 -26 320 44C300 24 268 24 249 42C230 22 198 22 178 42C158 22 126 22 107 42C88 24 56 24 36 44Z" fill="#ffc22e"/>
    <path d="M107 42C108 -10 136 -58 178 -68C220 -58 248 -10 249 42C230 22 198 22 178 42C158 22 126 22 107 42Z" fill="#ff7d4d"/></g>
    <g fill="#8fdcf2">{[[30, 118, 1], [48, 214, .8], [336, 84, .9], [900, 60, 1], [932, 150, .85], [880, 236, .7], [926, 268, 1], [40, 292, .7]].map(([x, y, s]) => <path key={`${x}-${y}`} transform={`translate(${x} ${y}) scale(${s})`} d="M0 -28C12 -8 17 2 17 11A17 17 0 0 1 -17 11C-17 2 -12 -8 0 -28Z"/>)}</g>
  </>,
  autumn: <>
    <Leaf x={64} y={62} size={98} angle={128} fill="#e2612a" wide={.32}/><Leaf x={62} y={58} size={92} angle={192} fill="#f5a42c" wide={.32}/><Leaf x={58} y={66} size={78} angle={62} fill="#c23f22" wide={.32}/>
    <Leaf x={884} y={296} size={100} angle={246} fill="#f5a42c" wide={.32}/><Leaf x={892} y={300} size={100} angle={186} fill="#e2612a" wide={.32}/><Leaf x={880} y={302} size={78} angle={104} fill="#c23f22" wide={.32}/>
    <Leaf x={350} y={22} size={54} angle={-52} fill="#f5a42c" wide={.32}/><Leaf x={560} y={306} size={50} angle={-108} fill="#e2612a" wide={.32}/>
  </>,
  winter: <>
    <g transform="translate(132 50) scale(.68) rotate(-9) translate(-172 -56)"><circle cx="172" cy="-88" r="29" fill="#fff"/><path d="M70 34C66 -40 112 -76 172 -76S278 -40 274 34Z" fill="#dc4f5f"/><path d="M74 6L98 -14L122 6L147 -14L172 6L197 -14L222 6L246 -14L271 6" fill="none" stroke="#fff" strokeWidth="9" strokeLinejoin="round"/><rect x="56" y="20" width="232" height="36" rx="18" fill="#fff"/><path d="M88 26V50M116 26V50M144 26V50M172 26V50M200 26V50M228 26V50M256 26V50" stroke="#c9d6e6" strokeWidth="6" strokeLinecap="round"/></g>
    <Spark x={920} y={34} r={40} fill="#dcefff"/><Spark x={868} y={14} r={20} fill="#fff"/><Spark x={42} y={286} r={28} fill="#dcefff"/>
    <path d="M610 296H760M790 296H918M690 276H850" stroke="#b9d6f5" strokeWidth="9" strokeLinecap="round" opacity=".75"/>
  </>,
  christmas: <>
    <path d="M0 0H960V20C936 46 910 40 892 24C868 60 824 54 806 26C778 44 744 42 726 22C700 52 654 52 632 24C604 44 566 42 548 22C520 48 484 46 466 24C440 44 398 44 380 24C340 40 300 34 280 20L60 24C46 58 10 54 0 30Z" fill="#fff"/><path d="M892 24C868 60 824 54 806 26M726 22C700 52 654 52 632 24M548 22C520 48 484 46 466 24" fill="none" stroke="#cfe2f3" strokeWidth="6" strokeLinecap="round"/>
    <g transform="translate(140 50) scale(.76) rotate(-8) translate(-170 -58)"><path d="M72 30C92 -52 156 -106 236 -92C282 -84 312 -44 320 0C296 -26 270 -34 248 -28C262 -10 268 8 270 30Z" fill="#d8232f"/><path d="M248 -28C262 -10 268 8 270 30H222C224 4 226 -18 248 -28Z" fill="#a91521"/><circle cx="320" cy="12" r="27" fill="#fff"/><rect x="54" y="18" width="234" height="40" rx="20" fill="#fff"/></g>
    <Leaf x={900} y={286} size={74} angle={98} fill="#2f9e4f" wide={.32}/><Leaf x={900} y={286} size={74} angle={-98} fill="#24853f" wide={.32}/><Leaf x={900} y={290} size={56} angle={180} fill="#37b05a" wide={.32}/><circle cx="886" cy="290" r="15" fill="#e8303b"/><circle cx="914" cy="290" r="15" fill="#e8303b"/><circle cx="900" cy="308" r="15" fill="#ff4a54"/>
  </>,
  "new-year": <>
    <Burst x={908} y={14} r={74} colours={["#ffd34d", "#ff7fb0"]}/><Burst x={42} y={24} r={60} colours={["#7fe0ff", "#ffd34d"]}/><Burst x={330} y={2} r={38} colours={["#ff9d5c", "#fff0b8"]}/><Burst x={914} y={274} r={44} colours={["#9be86a", "#ffd34d"]}/>
    <g>{[[470, 26, "#ff7fb0", 20], [600, 12, "#ffd34d", -30], [742, 28, "#7fe0ff", 45], [40, 232, "#ff7fb0", 30], [66, 298, "#ffd34d", -20], [390, 300, "#7fe0ff", 40], [560, 296, "#ffd34d", -35], [720, 302, "#ff7fb0", 15]].map(([x, y, fill, angle]) => <rect key={`${x}`} x="-10" y="-5" width="21" height="10" rx="3" fill={String(fill)} transform={`translate(${x} ${y}) rotate(${angle})`}/>)}</g>
  </>,
  pongal: <>
    <g transform="translate(40 332) scale(.86) translate(-40 -332)">{[[22, -5], [58, 4]].map(([x, tilt]) => <g key={x} transform={`rotate(${tilt} ${x} 330)`}><rect x={x - 11} y={-34} width="22" height="366" rx="9" fill="#8a4a7a"/><path d={`M${x - 11} 30H${x + 11}M${x - 11} 94H${x + 11}M${x - 11} 158H${x + 11}M${x - 11} 222H${x + 11}M${x - 11} 286H${x + 11}`} stroke="#f0d9a2" strokeWidth="7"/><path d={`M${x} -26C${x - 30} -70 ${x - 66} -70 ${x - 92} -40C${x - 58} -48 ${x - 32} -36 ${x} -26ZM${x} -26C${x + 34} -78 ${x + 82} -78 ${x + 112} -36C${x + 72} -52 ${x + 36} -40 ${x} -26ZM${x} -26C${x - 14} -80 ${x + 8} -104 ${x + 40} -112C${x + 20} -84 ${x + 14} -54 ${x} -26Z`} fill="#5fae3c"/></g>)}</g>
    <g transform="translate(908 330) scale(.74)"><path d="M-44 -112C-70 -108 -66 -78 -58 -62M44 -112C68 -108 66 -84 60 -70" fill="none" stroke="#fff" strokeWidth="16" strokeLinecap="round"/><path d="M-40 -104C-80 -84 -78 0 0 0S80 -84 40 -104Z" fill="#c9561f"/><path d="M-66 -52C-40 -38 40 -38 66 -52" fill="none" stroke="#ffd34d" strokeWidth="11"/><path d="M-34 -30L-24 -18L-14 -30M-10 -26L0 -14L10 -26M14 -30L24 -18L34 -30" fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round"/><rect x="-52" y="-120" width="104" height="22" rx="11" fill="#a8400f"/><path d="M-50 -118C-56 -146 -30 -152 -22 -140C-14 -164 18 -162 22 -142C38 -154 58 -140 50 -118Z" fill="#fff"/></g>
  </>,
  "tamil-new-year": <>
    <path d="M-8 -8C230 14 730 14 968 -8" fill="none" stroke="#c98a2b" strokeWidth="9" strokeLinecap="round"/>
    {[20, 114, 208, 302, 396, 490, 584, 678, 772, 866, 944].map((x, i) => <Leaf key={x} x={x} y={-2 + 8 * Math.sin((x / 960) * Math.PI)} size={i % 2 ? 50 : 58} fill={i % 2 ? "#5cb84a" : "#3d9a3f"} wide={.3}/>)}
    {[67, 161, 255, 349, 443, 537, 631, 725, 819, 905].map(x => <Marigold key={x} x={x} y={-2 + 8 * Math.sin((x / 960) * Math.PI)} r={22}/>)}
    <Leaf x={892} y={232} size={70} angle={-112} fill="#3d9a3f"/><Leaf x={886} y={232} size={64} angle={108} fill="#5cb84a"/><path d="M892 226C936 224 954 262 938 296C924 324 882 332 858 308C838 286 852 230 892 226Z" fill="#ffb81f"/><path d="M892 226C936 224 954 262 938 296C930 312 912 320 896 320C926 296 924 250 892 226Z" fill="#f2712b" opacity=".8"/>
  </>,
  deepavali: <>
    <Diya x={896} y={330} scale={1.22}/>{[70, 236, 402, 568, 734].map(x => <Diya key={x} x={x} y={350} scale={.62}/>)}
    <Spark x={920} y={26} r={42}/><Spark x={866} y={6} r={20} fill="#fff4c9"/><Spark x={44} y={40} r={36}/><Spark x={330} y={14} r={22} fill="#fff4c9"/><Spark x={46} y={180} r={18} fill="#ffb84d"/>
  </>,
};
export function LogoDressing({ season }: { season: SeasonId }) {
  return season === "default" ? null : <svg className="season-logo-art" viewBox="0 0 960 320" aria-hidden="true" focusable="false">{dressing[season]}</svg>;
}

/* ---------- Garland: one 120 x 34 tile, repeated along the bottom edge of the header ---------- */
const rope = (colour: string) => <path d="M0 1Q60 22 120 1" fill="none" stroke={colour} strokeWidth="1.8"/>;
const tiles: Record<Exclude<SeasonId, "default">, ReactNode> = {
  spring: <>{rope("#6f9a46")}<Leaf x={24} y={7} size={14} angle={25} fill="#7fbf4a"/><Leaf x={86} y={10} size={14} angle={-25} fill="#7fbf4a"/><Flower x={36} y={10} r={8} fill="#f27fb2"/><Flower x={62} y={13} r={9.5} fill="#ffa9cd"/><Flower x={98} y={8} r={7} fill="#f27fb2"/></>,
  summer: <>{[0, 20, 40, 60, 80, 100].map((x, i) => <path key={x} d={`M${x} 0H${x + 20}V10A10 10 0 0 1 ${x} 10Z`} fill={i % 2 ? "#fff6dc" : "#f8a722"}/>)}<path d="M0 0H120" stroke="#d98208" strokeWidth="2"/></>,
  monsoon: <>{[[10, 9], [32, 17], [54, 7], [76, 20], [98, 12]].map(([x, y]) => <g key={x}><path d={`M${x} 0V${y}`} stroke="#6fb3c0" strokeWidth="1.2"/><path d={`M${x} ${y}C${x + 4.5} ${y + 7} ${x + 5} ${y + 8} ${x + 5} ${y + 9.5}A5 5 0 0 1 ${x - 5} ${y + 9.5}C${x - 5} ${y + 8} ${x - 4.5} ${y + 7} ${x} ${y}Z`} fill="#4fa9bd"/></g>)}</>,
  autumn: <>{rope("#9a6a3c")}<Leaf x={16} y={6} size={19} angle={18} fill="#e2612a" wide={.34}/><Leaf x={40} y={10} size={18} angle={-14} fill="#f0a02c" wide={.34}/><Leaf x={64} y={11} size={20} angle={10} fill="#b8401f" wide={.34}/><Leaf x={90} y={8} size={18} angle={-18} fill="#e2822a" wide={.34}/></>,
  winter: <>{[[14, 9], [38, 17], [62, 8], [86, 19], [108, 11]].map(([x, y]) => <g key={x}><path d={`M${x} 0V${y}`} stroke="#a9bfda" strokeWidth="1"/><Spark x={x} y={y + 6} r={7} fill="#7fa6d6"/></g>)}</>,
  christmas: <>{rope("#1f6b3f")}{[["#e8303b", 14, 5], ["#f7b92e", 38, 9], ["#2f9e4f", 60, 11], ["#3b8fe0", 82, 9], ["#f7b92e", 106, 5]].map(([fill, x, y]) => <g key={x} transform={`translate(${x} ${y})`}><rect x="-2.5" y="-1" width="5" height="4" rx="1" fill="#1f4a30"/><path className="season-bulb" d="M0 3C6 8 5.5 15 0 17C-5.5 15 -6 8 0 3Z" fill={String(fill)}/></g>)}</>,
  "new-year": <>{rope("#c79528")}{[["#d8a531", 13, 4], ["#3a368c", 36, 8], ["#f0c75a", 60, 10], ["#3a368c", 84, 8], ["#d8a531", 107, 4]].map(([fill, x, y]) => <path key={x} transform={`translate(${x} ${y})`} d="M-10 0H10L0 18Z" fill={String(fill)}/>)}</>,
  pongal: <>{rope("#9a7a2c")}{[12, 36, 60, 84, 108].map((x, i) => <Leaf key={x} x={x} y={[4, 9, 11, 9, 4][i]} size={20} fill={i % 2 ? "#5cb84a" : "#3d8f3a"} wide={.28}/>)}<Marigold x={24} y={8} r={6.5}/><Marigold x={48} y={11} r={6.5} fill="#ffb81f" inner="#ffe07a"/><Marigold x={72} y={11} r={6.5}/><Marigold x={96} y={8} r={6.5} fill="#ffb81f" inner="#ffe07a"/></>,
  "tamil-new-year": <>{rope("#a8562a")}{[12, 36, 60, 84, 108].map((x, i) => <Leaf key={x} x={x} y={[4, 9, 11, 9, 4][i]} size={20} fill={i % 2 ? "#3d9a3f" : "#5cb84a"} wide={.28}/>)}<Marigold x={24} y={8} r={6.5} fill="#c9263f" inner="#f0596e"/><Marigold x={48} y={11} r={6.5}/><Marigold x={72} y={11} r={6.5} fill="#c9263f" inner="#f0596e"/><Marigold x={96} y={8} r={6.5}/></>,
  deepavali: <>{rope("#a5721f")}<Marigold x={2} y={3} r={6}/><Marigold x={118} y={3} r={6}/>{[[30, 8], [60, 11], [90, 8]].map(([x, y]) => <g key={x}><path d={`M${x} ${y}V${y + 5}`} stroke="#a5721f" strokeWidth="1.2"/><Diya x={x} y={y + 21} scale={.18}/></g>)}</>,
};
export function Garland({ season }: { season: SeasonId }) {
  const id = useId();
  if (season === "default") return null;
  return <svg className="season-garland" width="100%" height="34" aria-hidden="true" focusable="false"><defs><pattern id={id} width="120" height="34" patternUnits="userSpaceOnUse">{tiles[season]}</pattern></defs><rect width="100%" height="34" fill={`url(#${id})`}/></svg>;
}
