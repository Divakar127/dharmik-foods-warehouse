"use client";
import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from "react";

export type SelectOption = { value: string; label: string; description?: string; group?: string; swatch?: string; disabled?: boolean };

/**
 * Accessible custom dropdown for the warehouse: keyboard navigation, type-to-find, optional search,
 * option groups, descriptions and colour dots. Replaces native <select> so every form looks consistent.
 */
export function Select({ value, onChange, options, label, placeholder = "Choose…", disabled = false, searchable, name, size = "md" }: {
  value: string; onChange: (value: string) => void; options: SelectOption[]; label: string; placeholder?: string;
  disabled?: boolean; searchable?: boolean; name?: string; size?: "sm" | "md";
}) {
  const id = useId(), root = useRef<HTMLDivElement>(null), trigger = useRef<HTMLButtonElement>(null), list = useRef<HTMLUListElement>(null), search = useRef<HTMLInputElement>(null), menu = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false), [query, setQuery] = useState(""), [active, setActive] = useState(0), [above, setAbove] = useState(false);
  const typed = useRef({ text: "", at: 0 });
  const canSearch = searchable ?? options.length > 10;
  const selected = options.find(option => option.value === value);
  const visible = useMemo(() => {
    const text = query.trim().toLocaleLowerCase();
    return text ? options.filter(option => `${option.label} ${option.description || ""} ${option.group || ""}`.toLocaleLowerCase().includes(text)) : options;
  }, [options, query]);

  useEffect(() => {
    if (!open) return;
    // The menu lives in the browser's top layer (popover), so panels with overflow:hidden, tables and
    // dialogs never clip it. It is placed against the trigger and follows it while the page scrolls.
    const place = () => {
      const panel = menu.current, rect = trigger.current?.getBoundingClientRect();
      if (!panel || !rect) return;
      const room = window.innerHeight - rect.bottom, flip = room < 300 && rect.top > room;
      const width = Math.max(rect.width, 220), left = Math.min(Math.max(8, rect.left), window.innerWidth - width - 8);
      Object.assign(panel.style, { left: `${left}px`, width: `${width}px`, top: flip ? "auto" : `${rect.bottom + 6}px`, bottom: flip ? `${window.innerHeight - rect.top + 6}px` : "auto",
        maxHeight: `${Math.max(160, (flip ? rect.top : room) - 16)}px` });
      setAbove(flip);
    };
    try { menu.current?.showPopover?.(); } catch { /* already shown */ }
    place();
    window.addEventListener("resize", place); window.addEventListener("scroll", place, true);
    const index = Math.max(0, visible.findIndex(option => option.value === value));
    setActive(index);
    (canSearch ? search.current : list.current)?.focus({ preventScroll: true });
    const dismiss = (event: PointerEvent) => { if (!root.current?.contains(event.target as Node)) setOpen(false); };
    document.addEventListener("pointerdown", dismiss);
    return () => { document.removeEventListener("pointerdown", dismiss); window.removeEventListener("resize", place); window.removeEventListener("scroll", place, true); };
    // Focus and position only when the menu opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);
  useEffect(() => { list.current?.querySelector(`[data-index="${active}"]`)?.scrollIntoView({ block: "nearest" }); }, [active, open]);
  useEffect(() => { setActive(0); }, [query]);

  function close(focus = true) { setOpen(false); setQuery(""); if (focus) trigger.current?.focus({ preventScroll: true }); }
  function choose(option?: SelectOption) { if (!option || option.disabled) return; onChange(option.value); close(); }
  function move(step: number) {
    if (!visible.length) return;
    let next = active;
    for (let tries = 0; tries < visible.length; tries++) { next = (next + step + visible.length) % visible.length; if (!visible[next].disabled) break; }
    setActive(next);
  }
  function onKeyDown(event: KeyboardEvent) {
    if (!open) {
      if (["ArrowDown", "ArrowUp", "Enter", " "].includes(event.key)) { event.preventDefault(); setOpen(true); }
      return;
    }
    if (event.key === "ArrowDown") { event.preventDefault(); move(1); }
    else if (event.key === "ArrowUp") { event.preventDefault(); move(-1); }
    else if (event.key === "Home") { event.preventDefault(); setActive(0); }
    else if (event.key === "End") { event.preventDefault(); setActive(visible.length - 1); }
    else if (event.key === "Enter") { event.preventDefault(); choose(visible[active]); }
    else if (event.key === "Escape") { event.preventDefault(); event.stopPropagation(); close(); }
    else if (event.key === "Tab") { close(false); }
    else if (!canSearch && event.key.length === 1) {
      const now = Date.now(), memory = typed.current;
      memory.text = now - memory.at > 700 ? event.key : memory.text + event.key; memory.at = now;
      const match = visible.findIndex(option => option.label.toLocaleLowerCase().startsWith(memory.text.toLocaleLowerCase()));
      if (match >= 0) setActive(match);
    }
  }

  let lastGroup: string | undefined;
  const items: ReactNode[] = [];
  visible.forEach((option, index) => {
    if (option.group && option.group !== lastGroup) items.push(<li key={`group-${option.group}`} className="ui-select-group" role="presentation">{option.group}</li>);
    lastGroup = option.group;
    items.push(<li key={option.value} id={`${id}-option-${index}`} data-index={index} role="option" aria-selected={option.value === value} aria-disabled={option.disabled || undefined}
      className={`ui-select-option${index === active ? " is-active" : ""}`} onPointerMove={() => setActive(index)} onPointerDown={event => event.preventDefault()} onClick={() => choose(option)}>
      {option.swatch && <i className="ui-select-swatch" style={{ background: option.swatch }} aria-hidden="true" />}
      <span><strong>{option.label}</strong>{option.description && <small>{option.description}</small>}</span>
      {option.value === value && <svg className="ui-select-check" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m5 12 5 5 9-10" /></svg>}
    </li>);
  });

  return <div ref={root} className={`ui-select ui-select-${size}${open ? " is-open" : ""}${above ? " opens-above" : ""}`} onKeyDown={onKeyDown}
    onBlur={event => { if (open && !event.currentTarget.contains(event.relatedTarget as Node)) close(false); }}>
    {name && <input type="hidden" name={name} value={value} />}
    <button ref={trigger} type="button" className="ui-select-trigger" disabled={disabled} aria-haspopup="listbox" aria-expanded={open} aria-controls={open ? `${id}-list` : undefined}
      aria-label={`${label}: ${selected?.label || placeholder}`} onClick={() => open ? close() : setOpen(true)}>
      {selected?.swatch && <i className="ui-select-swatch" style={{ background: selected.swatch }} aria-hidden="true" />}
      <span className={selected ? undefined : "is-placeholder"}>{selected?.label || placeholder}</span>
      <svg className="ui-select-chevron" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6" /></svg>
    </button>
    {open && <div ref={menu} className="ui-select-menu" popover="manual">
      {canSearch && <div className="ui-select-search">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="M20 20l-3.5-3.5" /></svg>
        <input ref={search} type="text" value={query} onChange={event => setQuery(event.target.value)} placeholder={`Search ${label.toLocaleLowerCase()}`} aria-label={`Search ${label}`}
          role="combobox" aria-expanded="true" aria-controls={`${id}-list`} aria-activedescendant={visible.length ? `${id}-option-${active}` : undefined} autoComplete="off" />
      </div>}
      <ul ref={list} id={`${id}-list`} role="listbox" aria-label={label} tabIndex={canSearch ? -1 : 0} aria-activedescendant={!canSearch && visible.length ? `${id}-option-${active}` : undefined}>
        {items}
        {!visible.length && <li className="ui-select-empty" role="presentation">No matches for “{query}”</li>}
      </ul>
    </div>}
  </div>;
}

/** Label + control + hint, laid out like the warehouse's existing form labels. */
export function Field({ label, hint, children, wide = false }: { label: string; hint?: ReactNode; children: ReactNode; wide?: boolean }) {
  return <div className={`ui-field${wide ? " full" : ""}`}><span className="ui-field-label">{label}</span>{children}{hint && <small>{hint}</small>}</div>;
}
