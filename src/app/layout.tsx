import { ThemeProvider, ThemeToggle } from "../shared/theme";
import { themeInit } from "../shared/theme-init";
import "@fontsource/instrument-sans/latin-400.css";
import "@fontsource/instrument-sans/latin-500.css";
import "@fontsource/instrument-sans/latin-600.css";
import "@fontsource/instrument-sans/latin-700.css";
import "@fontsource/instrument-serif/latin-400.css";
import "@fontsource/noto-sans-tamil/400.css";
import "@fontsource/noto-sans-tamil/600.css";
import type { Metadata } from "next";
import { AppShell } from "../components/app-shell";
import { authorized } from "../lib/auth";
import "./globals.css";
import "./pantry.css";
import "../shared/theme.css";
import "../shared/refinement.css";
import "../shared/controls.css";
import "./brand-theme.css";
import "./ui-controls.css";
import "./app-shell.css";
import "./product-editor.css";
import "./charcoal.css";

function storeOrigin() {
  try { const url = new URL(process.env.STOREFRONT_URL || "http://localhost:3000"); return ["http:", "https:"].includes(url.protocol) && !url.username && !url.password ? url.origin : "http://localhost:3000"; }
  catch { return "http://localhost:3000"; }
}

export const metadata: Metadata = { title: "Dharmik Foods | Warehouse", description: "Manage the Dharmik Foods food catalog, warehouse inventory and publishing." };

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en" data-theme="light" suppressHydrationWarning><head><script id="theme-init" dangerouslySetInnerHTML={{__html:themeInit}}/></head><body><ThemeProvider>{await authorized() ? <AppShell storeUrl={storeOrigin()}>{children}</AppShell> : <><div className="warehouse-theme-toolbar"><span>Dharmik Foods · Warehouse</span><ThemeToggle/></div>{children}</>}</ThemeProvider></body></html>;
}
