"use client";
import { useEffect, useRef, useState } from "react";
import { HighlightMark, highlightIcons, type HighlightIcon } from "../shared/highlight-icon";
import type { Highlight, ProductPoint } from "../shared/product-highlights";

const most = 6;

/** A short list of points, each with an icon, a few words and an optional explanation. */
export function PointsEditor({ points, onChange, picks, automatic, labelId, tone }: { points: ProductPoint[]; onChange: (points: ProductPoint[]) => void; picks: ProductPoint[]; automatic: Highlight[]; labelId: string; tone: "good" | "care" }) {
  const [choosing, setChoosing] = useState<number | null>(null), list = useRef<HTMLUListElement>(null), added = useRef(false);
  useEffect(() => { if (added.current) { added.current = false; list.current?.querySelector<HTMLInputElement>("li:last-child input")?.focus(); } }, [points.length]);
  const edit = (index: number, change: Partial<ProductPoint>) => onChange(points.map((point, at) => at === index ? { ...point, ...change } : point));
  const add = (point: ProductPoint) => { added.current = true; setChoosing(null); onChange([...points, point]); };
  const unused = picks.filter(pick => ![...points, ...automatic].some(point => point.title.toLowerCase() === pick.title.toLowerCase()));
  return <div className="points-ed" data-tone={tone}>
    {points.length > 0 && <ul ref={list} aria-labelledby={labelId}>{points.map((point, index) => <li key={index}>
      <button type="button" className="points-icon" aria-expanded={choosing === index} aria-label={`Change icon, now ${highlightIcons.find(icon => icon.id === point.icon)?.label}`} onClick={() => setChoosing(choosing === index ? null : index)}><HighlightMark icon={point.icon} /></button>
      <div><input type="text" maxLength={40} aria-label={`Point ${index + 1}, in a few words`} placeholder={tone === "good" ? "High protein" : "Not for newborns"} value={point.title} onChange={event => edit(index, { title: event.target.value })} />
        <input type="text" maxLength={200} aria-label={`Point ${index + 1}, explained`} placeholder="Explain it in one line (optional)" value={point.detail} onChange={event => edit(index, { detail: event.target.value })} /></div>
      <button type="button" className="points-remove" aria-label={`Remove ${point.title || `point ${index + 1}`}`} onClick={() => { setChoosing(null); onChange(points.filter((_, at) => at !== index)); }}>×</button>
      {choosing === index && <div className="points-icons" role="group" aria-label="Choose an icon">{highlightIcons.map(icon => <button type="button" key={icon.id} title={icon.label} aria-label={icon.label} aria-pressed={icon.id === point.icon} onClick={() => { edit(index, { icon: icon.id as HighlightIcon }); setChoosing(null); }}><HighlightMark icon={icon.id} /></button>)}</div>}
    </li>)}</ul>}
    {points.length < most && <div className="pe-picks"><button type="button" onClick={() => add({ icon: tone === "good" ? "check" : "avoid", title: "", detail: "" })}>+ Write your own</button>{unused.map(pick => <button type="button" key={pick.title} onClick={() => add({ ...pick })}>{pick.title}</button>)}</div>}
    {automatic.length > 0 && <div className="points-auto"><small>Added for you from the label:</small><ul>{automatic.map(point => <li key={point.id}><HighlightMark icon={point.icon} size={16} />{point.short}</li>)}</ul></div>}
  </div>;
}
