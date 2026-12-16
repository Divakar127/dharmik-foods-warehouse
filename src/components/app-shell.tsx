"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { ThemeToggle } from "../shared/theme";
import { WarehouseBrand } from "./brand";

const icons: Record<string, ReactNode> = {
  products: <path d="M3 7l9-4 9 4-9 4-9-4zm0 0v10l9 4 9-4V7M12 11v10" />,
  families: <><circle cx="6.5" cy="12" r="3.5" /><circle cx="17.5" cy="7" r="3.5" /><circle cx="17.5" cy="17" r="3.5" /></>,
  orders: <><path d="M6 3h12l1 18H5L6 3z" /><path d="M9 7a3 3 0 0 0 6 0" /></>,
  customers: <><circle cx="12" cy="8" r="4" /><path d="M4 21v-1a8 8 0 0 1 16 0v1" /></>,
  enquiries: <><path d="M4 5h16v11H8l-4 4V5z" /><path d="M8 9h8M8 12h5" /></>,
  settings: <><path d="M4 6h16M4 12h16M4 18h16" /><circle cx="9" cy="6" r="2" /><circle cx="15" cy="12" r="2" /><circle cx="8" cy="18" r="2" /></>,
  partners: <><rect x="3" y="11" width="18" height="10" rx="2" /><path d="M7 11V7a5 5 0 0 1 10 0v4" /><circle cx="12" cy="16" r="1.5" /></>,
  store: <><path d="M4 9l1.5-5h13L20 9" /><path d="M4 9h16v11H4z" /><path d="M10 20v-6h4v6" /></>,
};
const Icon = ({ name }: { name: string }) => <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{icons[name]}</svg>;

const sections = [
  { label: "Catalog", links: [{ href: "/", label: "Products", icon: "products", hint: "Add, price and stock" }, { href: "/families", label: "Product families", icon: "families", hint: "Varieties & store display" }] },
  { label: "Sales", links: [{ href: "/orders", label: "Orders", icon: "orders", hint: "Payments & dispatch" }, { href: "/customers", label: "Customers", icon: "customers", hint: "Accounts & history" }, { href: "/enquiries", label: "Enquiries", icon: "enquiries", hint: "Customer messages" }] },
  { label: "Partnerships", links: [{ href: "/vendors", label: "Vendors", icon: "store", hint: "Applications & relationships" }, { href: "/partners", label: "Partner API", icon: "partners", hint: "Agent access & keys" }] },
  { label: "Store", links: [{ href: "/pantry", label: "Dashboard & settings", icon: "settings", hint: "Banners, delivery, stats" }] },
];
const titles: [string, string][] = [["/vendors", "Vendor partnerships"], ["/partners", "Partner API"], ["/families", "Product families"], ["/orders", "Orders"], ["/customers", "Customers"], ["/enquiries", "Enquiries"], ["/pantry", "Dashboard & settings"], ["/", "Products"]];

type Crumb = { href: string; label: string };
/** Where a page sits in the warehouse: section, page and (for detail pages) the item. */
function trail(path: string): Crumb[] {
  const section = sections.find(group => group.links.some(link => link.href !== "/" && (path === link.href || path.startsWith(`${link.href}/`))));
  if (path === "/" || !section) return [{ href: "/", label: "Products" }];
  const link = section.links.find(item => path === item.href || path.startsWith(`${item.href}/`))!;
  const crumbs: Crumb[] = [{ href: section.links[0].href, label: section.label }, { href: link.href, label: link.label }];
  if (path !== link.href) crumbs.push({ href: path, label: link.href === "/customers" ? "Customer details" : path === "/vendors/new" ? "Add vendor" : link.href === "/vendors" ? "Vendor profile" : "Details" });
  return crumbs;
}
/** The page one level up: a detail page goes to its list, a section page goes to Products. */
const parentOf = (path: string) => { const crumbs = trail(path); return crumbs.length > 2 ? crumbs[crumbs.length - 2].href : "/"; };

/** The public storefront address, resolved at runtime on the server (STOREFRONT_URL). */
const StoreUrl = createContext("http://localhost:3000");
export const useStoreUrl = () => useContext(StoreUrl);

/** One navigation frame for every signed-in warehouse page. */
export function AppShell({ children, storeUrl }: { children: ReactNode; storeUrl: string }) {
  const path = usePathname() || "/";
  const router = useRouter();
  const [open, setOpen] = useState(false), [leaving, setLeaving] = useState(false);
  // Count navigations inside the warehouse, so Back only uses browser history when it leads back into the warehouse.
  const visits = useRef<string[]>([]);
  useEffect(() => { if (visits.current[visits.current.length - 1] !== path) visits.current.push(path); }, [path]);
  function goBack() {
    if (visits.current.length > 1) { visits.current.pop(); router.back(); }
    // Opened directly (or reached by going up): go up a level, replacing this page so Back never loops.
    else { visits.current = []; router.replace(parentOf(path)); }
  }
  const crumbs = trail(path), isHome = path === "/";
  const active = (href: string) => href === "/" ? path === "/" : path === href || path.startsWith(`${href}/`);
  const title = titles.find(([href]) => active(href))?.[1] || "Warehouse";
  useEffect(() => { setOpen(false); }, [path]);
  useEffect(() => {
    const expired = () => window.location.assign("/");
    window.addEventListener("dm-session-expired", expired);
    return () => window.removeEventListener("dm-session-expired", expired);
  }, []);
  async function signOut() {
    setLeaving(true);
    try { await fetch("/api/session", { method: "DELETE" }); } finally { window.location.assign("/"); }
  }
  return <div className={`app-shell${open ? " is-menu-open" : ""}`}>
    <header className="app-topbar">
      <button type="button" className="app-menu-button" aria-label={open ? "Close menu" : "Open menu"} aria-expanded={open} aria-controls="app-sidebar" onClick={() => setOpen(!open)}><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">{open ? <path d="M6 6l12 12M18 6L6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}</svg></button>
      {!isHome && <button type="button" className="app-back app-back-compact" onClick={goBack} aria-label={`Back from ${title}`}><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M15 18l-6-6 6-6" /></svg></button>}
      <span className="app-topbar-title">{title}</span>
    </header>
    <aside id="app-sidebar" className="app-sidebar" aria-label="Warehouse">
      <div className="app-sidebar-brand"><WarehouseBrand /></div>
      <nav className="app-nav" aria-label="Warehouse sections">
        {sections.map(section => <div key={section.label} className="app-nav-section">
          <p>{section.label}</p>
          {section.links.map(link => <Link key={link.href} href={link.href} className={active(link.href) ? "is-active" : undefined} aria-current={active(link.href) ? "page" : undefined}>
            <Icon name={link.icon} /><span><strong>{link.label}</strong><small>{link.hint}</small></span>
          </Link>)}
        </div>)}
      </nav>
      <div className="app-sidebar-foot">
        <a className="app-store-link" href="/store" target="_blank" rel="noopener noreferrer"><Icon name="store" /><span>Open storefront</span><span aria-hidden="true">↗</span></a>
        <div className="app-sidebar-row"><ThemeToggle /><button type="button" className="app-signout" onClick={signOut} disabled={leaving}>{leaving ? "Signing out…" : "Sign out"}</button></div>
      </div>
    </aside>
    <button type="button" className="app-scrim" aria-label="Close menu" tabIndex={-1} onClick={() => setOpen(false)} />
    <div className="app-main">
      {!isHome && <div className="app-pagebar">
        <button type="button" className="app-back" onClick={goBack}><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M15 18l-6-6 6-6" /></svg>Back</button>
        <nav aria-label="Breadcrumb"><ol>
          <li><Link href="/">Warehouse</Link></li>
          {crumbs.map((crumb, index) => <li key={crumb.href + index}>{index === crumbs.length - 1 ? <span aria-current="page">{crumb.label}</span> : <Link href={crumb.href}>{crumb.label}</Link>}</li>)}
        </ol></nav>
      </div>}
      <StoreUrl.Provider value={storeUrl}>{children}</StoreUrl.Provider>
    </div>
  </div>;
}
