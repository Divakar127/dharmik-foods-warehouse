"use client";
import { useId } from "react";

/** 1–5 level control named by the family's scale, e.g. "Flavour: Mild … Robust". 0 means not set. */
export function LevelPicker({ label, low, high, value, onChange }: { label: string; low: string; high: string; value: number; onChange: (value: number) => void }) {
  const id = useId();
  return <div className="level-picker" role="group" aria-labelledby={`${id}-label`}>
    <span id={`${id}-label`} className="ui-field-label">{label}</span>
    <div className="level-picker-track">
      <button type="button" className="level-picker-clear" aria-pressed={value === 0} onClick={() => onChange(0)}>Not set</button>
      {[1, 2, 3, 4, 5].map(level => <button type="button" key={level} aria-pressed={value === level} aria-label={`${label} ${level} of 5${level === 1 ? `, ${low}` : level === 5 ? `, ${high}` : ""}`} className={value && level <= value ? "is-filled" : undefined} onClick={() => onChange(level)}>{level}</button>)}
    </div>
    <div className="level-picker-ends" aria-hidden="true"><span>1 · {low}</span><span>5 · {high}</span></div>
  </div>;
}
