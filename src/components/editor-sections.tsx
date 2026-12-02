"use client";
import { useEffect, useRef, useState } from "react";

/** Section menu for a long form: lists its fieldsets, highlights the one in view and jumps on click. */
export function EditorSections() {
  const nav = useRef<HTMLElement>(null);
  const [sections, setSections] = useState<{ id: string; label: string }[]>([]), [active, setActive] = useState("");
  useEffect(() => {
    const form = nav.current?.closest("form");
    const scroller = nav.current?.closest(".editor-layout")?.querySelector<HTMLElement>(".editor-form");
    if (!form || !scroller) return;
    const read = () => setSections([...form.querySelectorAll<HTMLFieldSetElement>("fieldset[id]")].map(fieldset => ({ id: fieldset.id, label: fieldset.querySelector("legend")?.textContent || fieldset.id })));
    read();
    const mutations = new MutationObserver(read);
    mutations.observe(form, { childList: true, subtree: true });
    const onScroll = () => {
      const top = scroller.getBoundingClientRect().top + 80;
      const current = [...form.querySelectorAll<HTMLFieldSetElement>("fieldset[id]")].filter(fieldset => fieldset.getBoundingClientRect().top <= top).pop();
      setActive(current?.id || form.querySelector("fieldset[id]")?.id || "");
    };
    // The dialog starts closed (zero size); measure again whenever it opens or resizes.
    const resize = new ResizeObserver(() => { if (scroller.clientHeight) { scroller.scrollTop = 0; onScroll(); } });
    resize.observe(scroller);
    scroller.addEventListener("scroll", onScroll, { passive: true });
    return () => { mutations.disconnect(); resize.disconnect(); scroller.removeEventListener("scroll", onScroll); };
  }, []);
  return <nav ref={nav} className="editor-nav" aria-label="Product form sections">
    <p>Sections</p>
    {sections.map((section, index) => <button type="button" key={section.id} className={active === section.id ? "is-active" : undefined} aria-current={active === section.id ? "true" : undefined}
      onClick={() => { document.getElementById(section.id)?.scrollIntoView({ behavior: "smooth", block: "start" }); setActive(section.id); }}>
      <span aria-hidden="true">{index + 1}</span>{section.label}
    </button>)}
  </nav>;
}
