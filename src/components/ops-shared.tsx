"use client";
import { useCallback, useEffect, useState } from "react";
import { request } from "../lib/api";

export const inr = (value: string | number) => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 2 }).format(Number(value || 0));
export const when = (value?: string | null) => value ? new Date(value).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" }) : "—";
export const day = (value?: string | null) => value ? new Date(value).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) : "—";
export const words = (value: string) => value.replaceAll("_", " ");

export const FULFILLMENT: Record<string, { label: string; tone: string }> = {
  on_hold: { label: "Awaiting payment", tone: "muted" }, review_required: { label: "Needs review", tone: "danger" },
  processing: { label: "To pack", tone: "warn" }, packed: { label: "Packed", tone: "warn" }, shipped: { label: "Shipped", tone: "info" },
  out_for_delivery: { label: "Out for delivery", tone: "info" }, delivered: { label: "Delivered", tone: "ok" },
  cancelled: { label: "Cancelled", tone: "muted" }, returned_to_origin: { label: "Returned (RTO)", tone: "danger" },
};
export const PAYMENT: Record<string, { label: string; tone: string }> = {
  unpaid: { label: "Unpaid", tone: "muted" }, paid: { label: "Paid", tone: "ok" }, cod_pending: { label: "COD · to collect", tone: "warn" },
  refunded: { label: "Refunded", tone: "muted" }, cancelled: { label: "Cancelled", tone: "muted" }, not_collected: { label: "COD not collected", tone: "danger" },
  not_required: { label: "No charge", tone: "muted" },
};
export function Pill({ map, value }: { map: Record<string, { label: string; tone: string }>; value: string }) {
  const item = map[value] || { label: words(value), tone: "muted" };
  return <span className={`ops-pill tone-${item.tone}`}>{item.label}</span>;
}

/** Load JSON from the warehouse proxy, with reload. */
export function useResource<T>(url: string | null) {
  const [data, setData] = useState<T | null>(null), [error, setError] = useState(""), [loading, setLoading] = useState(!!url), [revision, setRevision] = useState(0);
  useEffect(() => {
    if (!url) return;
    const controller = new AbortController();
    setLoading(true); setError("");
    request<T>(url, { signal: controller.signal }).then(result => { if (!controller.signal.aborted) setData(result); })
      .catch(e => { if (!controller.signal.aborted) setError((e as Error).message); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [url, revision]);
  const reload = useCallback(() => setRevision(r => r + 1), []);
  return { data, setData, error, loading, reload };
}

/** Run a mutation with busy/error/notice state. */
export function useAction() {
  const [busy, setBusy] = useState(false), [error, setError] = useState(""), [notice, setNotice] = useState("");
  const run = useCallback(async <T,>(fn: () => Promise<T>, success = "") => {
    setBusy(true); setError(""); setNotice("");
    try { const result = await fn(); if (success) setNotice(success); return result; }
    catch (e) { setError((e as Error).message); return undefined; }
    finally { setBusy(false); }
  }, []);
  return { busy, error, notice, run, setError, setNotice };
}

export function Feedback({ error, notice }: { error?: string; notice?: string }) {
  return <>{error && <p className="alert ops-feedback" role="alert">{error}</p>}{notice && <p className="success ops-feedback" role="status">{notice}</p>}</>;
}

export function Heading({ eyebrow, title, text, children }: { eyebrow: string; title: string; text: string; children?: React.ReactNode }) {
  return <div className="title-row ops-heading"><div><p className="eyebrow">{eyebrow}</p><h1>{title}</h1><p>{text}</p></div>{children && <div className="ops-heading-actions">{children}</div>}</div>;
}
