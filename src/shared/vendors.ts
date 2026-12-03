/** Supplier lifecycle shared by the vendor board, list and profile. Mirrors backend/app/vendors.py. */
export type VendorStage = "new" | "screening" | "samples" | "compliance" | "terms" | "active" | "on_hold" | "declined" | "archived";
export const pipelineStages: { value: VendorStage; label: string; goal: string }[] = [
  { value: "new", label: "New", goal: "Assign an owner and read the application" },
  { value: "screening", label: "Screening", goal: "Check range fit, pricing and capacity" },
  { value: "samples", label: "Samples", goal: "Request and taste-test product samples" },
  { value: "compliance", label: "Compliance", goal: "Verify FSSAI, GST and certificates" },
  { value: "terms", label: "Terms", goal: "Agree payment terms, lead time and margin" },
  { value: "active", label: "Active partner", goal: "Onboarded and ready to list products" },
];
export const closedStages: { value: VendorStage; label: string }[] = [
  { value: "on_hold", label: "On hold" }, { value: "declined", label: "Declined" }, { value: "archived", label: "Archived" },
];
export const stageLabel = (stage: string) => [...pipelineStages, ...closedStages].find(s => s.value === stage)?.label || stage;

export type VendorFlags = { overdue: boolean; due_today: boolean; documents_expiring: number; documents_expired: number; unassigned: boolean; stale: boolean };
export type VendorSummary = {
  id: string; reference: string; business_name: string; brand_name: string; name: string; email: string; phone: string; business_type: string;
  city: string; state: string; categories: string[]; channels: ("online" | "store")[]; stage: VendorStage; version: number; created_at: string;
  updated_at: string; stage_since: string; owner: string; follow_up: string | null; waiting_on_vendor: boolean; waiting_note: string; source: string;
  gstin: string; fssai_number: string; score: number | null; flags: VendorFlags; samples_summary: { total: number; passed: number };
  documents_summary: { total: number; verified: number }; message_preview?: string;
};
export type Sample = { id: string; product: string; requested_on: string | null; received_on: string | null; result: "pending" | "passed" | "failed"; note: string };
export type VendorDocument = { id: string; kind: DocumentKind; number: string; expires_on: string | null; verified: boolean; note: string };
export type Terms = { payment_terms: string; lead_time_days: number | null; moq: string; margin: string; delivery: "" | "direct_store" | "warehouse" | "courier"; notes: string };
export type Activity = { id: string; at: string; by: string; kind: string; text: string };
export type VendorDetail = VendorSummary & {
  product_summary: string; supply_capacity: string; certifications: string; catalog_url: string; consent_at: string | null;
  scores: Partial<Record<ScoreKey, number>>; samples: Sample[]; documents: VendorDocument[]; terms: Partial<Terms>; approved_channels: ("online" | "store")[];
  decision_reason: string; decided_at: string | null; activity: Activity[]; duplicates: { id: string; reference: string; business_name: string; stage: VendorStage }[];
};
export type VendorKpis = { active: number; in_pipeline: number; new_this_week: number; overdue: number; waiting_on_vendor: number; unassigned: number; documents_expiring: number; attention: number; avg_days_to_decision: number | null };
export type VendorPage = { items: VendorSummary[]; total: number; page: number; page_size: number; counts: Record<VendorStage, number>; owners: string[]; kpis: VendorKpis };

export type ScoreKey = "quality" | "price" | "packaging" | "shelf_life" | "reliability";
export const scoreCriteria: { key: ScoreKey; label: string; hint: string }[] = [
  { key: "quality", label: "Product quality", hint: "Taste, purity, consistency across samples" },
  { key: "price", label: "Price & margin", hint: "Competitive cost and healthy margin" },
  { key: "packaging", label: "Packaging & labelling", hint: "FSSAI-compliant labels, shelf-ready packs" },
  { key: "shelf_life", label: "Shelf life", hint: "Enough life left on delivery" },
  { key: "reliability", label: "Supply reliability", hint: "Capacity, lead time, responsiveness" },
];

export type DocumentKind = "fssai" | "gst" | "organic" | "lab_report" | "trademark" | "msme" | "other";
export const documentKinds: { value: DocumentKind; label: string; hint: string }[] = [
  { value: "fssai", label: "FSSAI licence", hint: "14-digit licence or registration; check on FoSCoS" },
  { value: "gst", label: "GST registration", hint: "15-character GSTIN; check on the GST portal" },
  { value: "organic", label: "Organic certificate", hint: "NPOP / India Organic / Jaivik Bharat" },
  { value: "lab_report", label: "Lab test report", hint: "NABL-accredited lab, recent batch" },
  { value: "trademark", label: "Trademark / brand authorisation", hint: "Proof they may sell the brand" },
  { value: "msme", label: "MSME / Udyam", hint: "Udyam registration certificate" },
  { value: "other", label: "Other", hint: "Any other licence or certificate" },
];
export const documentLabel = (kind: string) => documentKinds.find(k => k.value === kind)?.label || kind;

export const activityKinds = [
  { value: "note", label: "Note" }, { value: "call", label: "Call" }, { value: "email", label: "Email" },
  { value: "whatsapp", label: "WhatsApp" }, { value: "meeting", label: "Meeting" }, { value: "visit", label: "Site visit" },
] as const;
export const sources = [
  { value: "outreach", label: "Our outreach" }, { value: "walk_in", label: "Walk-in / store visit" }, { value: "referral", label: "Referral" },
  { value: "trade_fair", label: "Trade fair / expo" }, { value: "other", label: "Other" },
];
export const sourceLabel = (source: string) => source === "website" ? "Website application" : sources.find(s => s.value === source)?.label || source;
export const businessTypes = ["producer", "manufacturer", "distributor", "farmer", "other"];
export const titleCase = (value: string) => value ? value[0].toUpperCase() + value.slice(1).replace(/_/g, " ") : value;

/** Ready-made messages. Staff send them from their own email / WhatsApp; nothing is sent automatically. */
export const templates: { id: string; label: string; subject: string; body: (v: VendorSummary) => string }[] = [
  { id: "ack", label: "Acknowledge application", subject: "Your Dharmik Foods application",
    body: v => `Hello ${v.name},\n\nThank you for introducing ${v.business_name} to Dharmik Foods. Our team is reviewing your range and will be in touch with next steps.\n\nYour reference: ${v.reference}\n\nWarm regards,\nDharmik Foods` },
  { id: "samples", label: "Request samples", subject: "Product samples for Dharmik Foods",
    body: v => `Hello ${v.name},\n\nWe would like to taste-test a few products from ${v.business_name}. Could you share samples of your key varieties, with pack sizes, MRP and shelf life?\n\nReference: ${v.reference}\n\nThank you,\nDharmik Foods` },
  { id: "documents", label: "Request licences & documents", subject: "Licences and documents for your Dharmik application",
    body: v => `Hello ${v.name},\n\nTo continue, please share:\n• FSSAI licence / registration\n• GST registration certificate\n• Any organic or lab test certificates\n\nReference: ${v.reference}\n\nThank you,\nDharmik Foods` },
  { id: "terms", label: "Discuss commercial terms", subject: "Next steps with Dharmik Foods",
    body: v => `Hello ${v.name},\n\nWe enjoyed reviewing ${v.business_name}. We would like to discuss pricing, margins, payment terms and lead times. When would be a good time to talk?\n\nReference: ${v.reference}\n\nRegards,\nDharmik Foods` },
  { id: "welcome", label: "Welcome aboard", subject: "Welcome to Dharmik Foods",
    body: v => `Hello ${v.name},\n\nWe are delighted to welcome ${v.business_name} as a Dharmik Foods partner. Our team will share onboarding details for your first products shortly.\n\nReference: ${v.reference}\n\nWarm regards,\nDharmik Foods` },
  { id: "decline", label: "Polite decline", subject: "Your Dharmik Foods application",
    body: v => `Hello ${v.name},\n\nThank you for your interest in partnering with Dharmik Foods. After careful review we are not able to take ${v.business_name}'s application forward at this time. We will keep your details on file.\n\nReference: ${v.reference}\n\nKind regards,\nDharmik Foods` },
];

/** The team member's name, remembered on this device and recorded against their changes. */
export const staffNameKey = "dm_staff_name";
export const daysSince = (iso: string) => Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 86400000));
export const shortDate = (iso: string) => new Date(iso.length === 10 ? `${iso}T00:00:00` : iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
export const dateTime = (iso: string) => new Date(iso).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" });
export const initials = (name: string) => name.split(/\s+/).filter(Boolean).slice(0, 2).map(part => part[0]).join("").toUpperCase();
export const newId = () => Math.random().toString(36).slice(2, 10).padEnd(8, "0");
