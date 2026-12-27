import qrcode from "../vendor/qrcode";
import type { Product } from "../shared/catalog";
import type { ProductFamily } from "../shared/families";

/*
 * What the store's /s/<code> address understands (src/shared/scan.ts in the storefront):
 * p<number> for one product, "high-fibre-low-sugar" for that shelf, or a product family's web name.
 */
export type ScanItem = { code: string; kind: "shelf" | "food"; name: string; title: string; note: string; call: string; image: string; price: string; pack: string };

export const fibreShelf: ScanItem = { code: "high-fibre-low-sugar", kind: "shelf", name: "High in fibre, low in sugar", title: "High in fibre, low in sugar", note: "Fibre, sugar and protein side by side", call: "Scan to compare fibre, sugar and protein", image: "/campaigns/nuts.webp", price: "", pack: "" };
export const familyItem = (family: ProductFamily): ScanItem => ({ code: family.slug, kind: "shelf", name: family.name, title: family.name, note: `${family.variety_count} ${family.variety_count === 1 ? "kind" : "kinds"} to choose from`, call: "Scan to compare every kind", image: family.image_url, price: "", pack: "" });
const lowerFirst = (text: string) => text.charAt(0).toLowerCase() + text.slice(1);
export const productItem = (p: Product): ScanItem => {
  const contains = /^contains[^.]*/i.exec(p.allergens || "")?.[0];
  return { code: `p${p.id}`, kind: "food", name: p.name, title: p.name, note: p.best_for ? `For ${lowerFirst(p.best_for)}` : contains || "", call: p.family_slug ? "Scan for taste and other kinds" : "Scan for what is inside", image: p.image_url, price: String(p.price), pack: p.pack_size };
};

export const scanAddress = (store: string, code: string) => `${store.replace(/\/+$/, "")}/s/${code}`;

/** Every scanner needs a clear border four squares wide, so it is always part of the picture. */
const border = 4;
export function codeShape(text: string) {
  const qr = qrcode(0, "M");
  qr.addData(text); qr.make();
  const count = qr.getModuleCount(), cells: [number, number, number][] = [];
  for (let row = 0; row < count; row++) for (let col = 0; col < count; col++) {
    if (!qr.isDark(row, col)) continue;
    const start = col;
    while (col + 1 < count && qr.isDark(row, col + 1)) col++;
    cells.push([start + border, row + border, col - start + 1]);
  }
  return { size: count + border * 2, cells, path: cells.map(([x, y, width]) => `M${x} ${y}h${width}v1h-${width}z`).join("") };
}
const ink = "#061457";
export const codeSvg = (text: string) => { const { size, path } = codeShape(text); return `<svg xmlns="http://www.w3.org/2000/svg" width="100mm" height="100mm" viewBox="0 0 ${size} ${size}" shape-rendering="crispEdges"><path fill="#fff" d="M0 0h${size}v${size}H0z"/><path fill="${ink}" d="${path}"/></svg>`; };

function save(blob: Blob, name: string) {
  const link = document.createElement("a"), url = URL.createObjectURL(blob);
  link.href = url; link.download = name; link.click();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}
/** "Honey QR code.png": the name staff will look for in their downloads. The pack size keeps two sizes of one food apart. */
const fileName = (item: ScanItem, type: string) => `${[item.name, item.pack].filter(Boolean).join(" ").replace(/[\\/:*?"<>|]+/g, " ").replace(/\s+/g, " ").trim()} QR code.${type}`;
export const downloadSvg = (text: string, item: ScanItem) => save(new Blob([codeSvg(text)], { type: "image/svg+xml" }), fileName(item, "svg"));
export function downloadPng(text: string, item: ScanItem) {
  const { size, cells } = codeShape(text), scale = Math.ceil(1600 / size), canvas = document.createElement("canvas"), draw = canvas.getContext("2d")!;
  canvas.width = canvas.height = size * scale;
  draw.fillStyle = "#fff"; draw.fillRect(0, 0, canvas.width, canvas.height);
  draw.fillStyle = ink; for (const [x, y, width] of cells) draw.fillRect(x * scale, y * scale, width * scale, scale);
  return new Promise<void>(done => canvas.toBlob(blob => { if (blob) save(blob, fileName(item, "png")); done(); }));
}
