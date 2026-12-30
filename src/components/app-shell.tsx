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
  signout: <><path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3" /><path d="M10 17l-5-5 5-5M5 12h11" /></>,
  inventory: <><path d="M4 20V9l8-5 8 5v11" /><path d="M8 20v-6h8v6M8 17h8" /></>,
  book: <><path d="M12 6c-2-1.500-5-2-8-2v14c3 0 6 .5 8 2 2-1.500 5-2 8-2V4c-3 0-6 .5-8 2z" /><path d="M12 6v14" /></>,
  star: <path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1-5.4-2.9-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z" />,
  returns: <><path d="M9 14L4 9l5-5" /><path d="M4 9h11a5 5 0 0 1 0 10h-3" /></>,
  gift: <><rect x="3" y="8" width="18" height="4" rx="1" /><path d="M12 8v13M5 12v9h14v-9M12 8c-1.5-3-5-3.5-5-1.2C7 8 9.5 8 12 8zm0 0c1.5-3 5-3.5 5-1.2C17 8 14.5 8 12 8z" /></>,
  tag: <><path d="M3 12V4h8l9 9-8 8-9-9z" /><circle cx="7.5" cy="8.5" r="1.5" /></>,
  chart: <><path d="M4 20V4M4 20h16" /><path d="M8 16v-4M12 16V8M16 16v-6" /></>,
  scan: <><path d="M4 8V4h4M16 4h4v4M20 16v4h-4M8 20H4v-4" /><path d="M9 9h2v2H9zM13 13h2v2h-2zM14 9h1M9 14h1" /></>,
  palette: <><path d="M12 3a9 9 0 1 0 0 18c1.6 0 2-1 1.6-2.2-.5-1.4.3-2.8 1.9-2.8H18a3 3 0 0 0 3-3c0-5.500-4-10-9-10z" /><circle cx="7.500" cy="11" r="1" /><circle cx="11" cy="7.500" r="1" /><circle cx="15.500" cy="8.500" r="1" /></>,
  external: <><path d="M14 4h6v6M20 4l-9 9" /><path d="M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5" /></>,
};
const Icon = ({ name, size = 18 }: { name: string; size?: number }) => <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{icons[name]}</svg>;

type NavLink = { href: string; label: string; icon: string; hint: string; badge?: keyof Attention };
type Attention = { orders_to_ship: number; returns_open: number; reviews_pending: number; stock_alerts: number; guides_review: number };
const sections: { label: string; links: NavLink[] }[] = [
  { label: "Catalog", links: [{ href: "/", label: "Products", icon: "products", hint: "Add, price and stock" }, { href: "/inventory", label: "Inventory & lots", icon: "inventory", hint: "Batches, expiry, low stock", badge: "stock_alerts" }, { href: "/families", label: "Product families", icon: "families", hint: "Varieties & store display" }, { href: "/guides", label: "Product guides", icon: "book", hint: "Benefits, use & recipes", badge: "guides_review" }, { href: "/reviews", label: "Reviews", icon: "star", hint: "Ratings to moderate", badge: "reviews_pending" }] },
  { label: "Sales", links: [{ href: "/orders", label: "Orders", icon: "orders", hint: "Pack, ship & refund", badge: "orders_to_ship" }, { href: "/returns", label: "Returns", icon: "returns", hint: "Refunds & replacements", badge: "returns_open" }, { href: "/promotions", label: "Promotions & checkout", icon: "tag", hint: "Promo codes, COD, slots" }, { href: "/combos", label: "Combos & gift boxes", icon: "products", hint: "Packs that cost less together" }, { href: "/scan-codes", label: "Scan codes", icon: "scan", hint: "Print codes for your stall" }, { href: "/rewards", label: "Rewards & reminders", icon: "gift", hint: "Points, referrals, WhatsApp" }, { href: "/customers", label: "Customers", icon: "customers", hint: "Accounts & history" }, { href: "/enquiries", label: "Enquiries", icon: "enquiries", hint: "Customer messages" }] },
  { label: "Partnerships", links: [{ href: "/vendors", label: "Vendors", icon: "store", hint: "Applications & relationships" }, { href: "/partners", label: "Partner API", icon: "partners", hint: "Agent access & keys" }] },
  { label: "Store", links: [{ href: "/analytics", label: "Sales analytics", icon: "chart", hint: "Revenue, conversion, top products" }, { href: "/themes", label: "Store themes", icon: "palette", hint: "Seasonal & festival looks" }, { href: "/pantry", label: "Dashboard & settings", icon: "settings", hint: "Banners, delivery, stats" }] },
];
const titles: [string, string][] = [["/vendors", "Vendor partnerships"], ["/partners", "Partner API"], ["/families", "Product families"], ["/orders", "Orders"], ["/returns", "Returns"], ["/guides", "Product guides"], ["/reviews", "Reviews"], ["/promotions", "Promotions & checkout"], ["/combos", "Combos & gift boxes"], ["/scan-codes", "Scan codes"], ["/rewards", "Rewards & reminders"], ["/inventory", "Inventory & lots"], ["/analytics", "Sales analytics"], ["/customers", "Customers"], ["/enquiries", "Enquiries"], ["/themes", "Store themes"], ["/pantry", "Dashboard & settings"], ["/", "Products"]];

type Crumb = { href: string; label: string };
/** Where a page sits in the warehouse: section, page and (for detail pages) the item. */
function trail(path: string): Crumb[] {
  const section = sections.find(group => group.links.some(link => link.href !== "/" && (path === link.href || path.startsWith(`${link.href}/`))));
  if (path === "/" || !section) return [{ href: "/", label: "Products" }];
  const link = section.links.find(item => path === item.href || path.startsWith(`${item.href}/`))!;
  const crumbs: Crumb[] = [{ href: section.links[0].href, label: section.label }, { href: link.href, label: link.label }];
  if (path !== link.href) crumbs.push({ href: path, label: link.href === "/guides" ? "Guide" : link.href === "/customers" ? "Customer details" : link.href === "/orders" ? "Order details" : path === "/vendors/new" ? "Add vendor" : link.href === "/vendors" ? "Vendor profile" : "Details" });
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
  const [open, setOpen] = useState(false), [leaving, setLeaving] = useState(false), [attention, setAttention] = useState<Attention | null>(null);
  // Counts of work waiting, refreshed on navigation and every two minutes.
  useEffect(() => {
    let live = true;
    const load = () => fetch("/api/warehouse/attention", { cache: "no-store" }).then(r => r.ok ? r.json() : null).then(data => { if (live && data) setAttention(data); }).catch(() => {});
    load(); const timer = setInterval(load, 120000);
    return () => { live = false; clearInterval(timer); };
  }, [path]);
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
      <button type="button" className="app-topbar-signout" onClick={signOut} disabled={leaving} aria-label="Sign out" title="Sign out"><Icon name="signout" /></button>
    </header>
    <aside id="app-sidebar" className="app-sidebar" aria-label="Warehouse">
      <div className="app-sidebar-brand"><WarehouseBrand /></div>
      <nav className="app-nav" aria-label="Warehouse sections">
        {sections.map(section => <div key={section.label} className="app-nav-section">
          <p>{section.label}</p>
          {section.links.map(link => <Link key={link.href} href={link.href} className={active(link.href) ? "is-active" : undefined} aria-current={active(link.href) ? "page" : undefined}>
            <Icon name={link.icon} /><span><strong>{link.label}</strong><small>{link.hint}</small></span>{link.badge && attention && attention[link.badge] > 0 && <em className="app-nav-badge" aria-label={`${attention[link.badge]} waiting`}>{attention[link.badge] > 99 ? "99+" : attention[link.badge]}</em>}
          </Link>)}
        </div>)}
      </nav>
      <div className="app-sidebar-foot">
        <div className="app-sidebar-mobile"><a className="app-store-link" href="/store" target="_blank" rel="noopener noreferrer"><Icon name="external" size={16} /><span>Open storefront</span></a><ThemeToggle /></div>
        <div className="app-sidebar-user"><span className="app-avatar" aria-hidden="true">WS</span><span><strong>Warehouse staff</strong><small>Signed in</small></span>
          <button type="button" className="app-sidebar-signout" onClick={signOut} disabled={leaving} aria-label="Sign out" title="Sign out"><Icon name="signout" /></button></div>
      </div>
    </aside>
    <button type="button" className="app-scrim" aria-label="Close menu" tabIndex={-1} onClick={() => setOpen(false)} />
    <div className="app-main">
      <div className="app-pagebar">
        {!isHome && <button type="button" className="app-back" onClick={goBack}><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M15 18l-6-6 6-6" /></svg>Back</button>}
        <nav aria-label="Breadcrumb"><ol>
          <li><Link href="/">Warehouse</Link></li>
          {crumbs.map((crumb, index) => <li key={crumb.href + index}>{index === crumbs.length - 1 ? <span aria-current="page">{crumb.label}</span> : <Link href={crumb.href}>{crumb.label}</Link>}</li>)}
        </ol></nav>
        <div className="app-pagebar-actions">
          <a className="app-bar-link" href="/store" target="_blank" rel="noopener noreferrer"><Icon name="external" size={16} />Storefront</a>
          <ThemeToggle />
          <button type="button" className="app-bar-signout" onClick={signOut} disabled={leaving}><Icon name="signout" size={16} />{leaving ? "Signing out…" : "Sign out"}</button>
        </div>
      </div>
      <StoreUrl.Provider value={storeUrl}>{children}</StoreUrl.Provider>
    </div>
  </div>;
}
