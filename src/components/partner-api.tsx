"use client";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { request } from "../lib/api";
import { sensitiveScopes, type ApiActivityPage, type ApiClient, type ApiClientList, type IssuedKey } from "../shared/partners";

const when = (value: string | null) => value ? new Date(value).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" }) : "Never";

/** Warehouse page for partner agents: clients, scopes, API keys and their activity on the remote MCP endpoint. */
export function PartnerApi({ mcpUrl }: { mcpUrl: string }) {
  const [list, setList] = useState<ApiClientList>({ items: [], scopes: {} });
  const [selectedId, setSelectedId] = useState(""), [loading, setLoading] = useState(true), [error, setError] = useState("");
  const [creating, setCreating] = useState(false);
  const load = useCallback(async (select?: string) => {
    setLoading(true); setError("");
    try {
      const result = await request<ApiClientList>("/api/warehouse/api-clients");
      setList(result);
      setSelectedId(current => select || current || result.items[0]?.id || "");
    } catch (e) { setError((e as Error).message); } finally { setLoading(false); }
  }, []);
  useEffect(() => { void load(); }, [load]);
  useEffect(() => { const expired = () => window.location.assign("/?next=/partners"); window.addEventListener("dm-session-expired", expired); return () => window.removeEventListener("dm-session-expired", expired); }, []);
  const selected = list.items.find(client => client.id === selectedId) || null;

  return <main className="partner-workspace">
    <div className="partner-heading"><div><p className="eyebrow">PARTNERSHIPS / PARTNER API</p><h1>Let partners’ agents work with your store.</h1><p>Each partner gets its own API key and permissions. Changes their agents make go live on the store immediately and are recorded under the partner’s name.</p></div><button className="primary" onClick={() => { setCreating(true); setSelectedId(""); }}>Add a partner</button></div>
    <ConnectionGuide mcpUrl={mcpUrl}/>
    {error && <p className="alert" role="alert">{error} <button onClick={() => void load()}>Try again</button></p>}
    <div className="partner-columns">
      <section className="partner-list" aria-label="Partners" aria-busy={loading}>
        {loading && !list.items.length ? <p role="status">Loading partners…</p> : list.items.length ? list.items.map(client => <button key={client.id} className="partner-row" aria-pressed={client.id === selectedId && !creating} onClick={() => { setCreating(false); setSelectedId(client.id); }}>
          <span className="partner-row-top"><strong>{client.name}</strong><span className={`partner-status status-${client.status}`}>{client.status === "active" ? "Active" : "Suspended"}</span></span>
          <small>{client.scopes.length} {client.scopes.length === 1 ? "permission" : "permissions"} · {client.keys.filter(k => !k.revoked_at).length} active {client.keys.filter(k => !k.revoked_at).length === 1 ? "key" : "keys"}</small>
        </button>) : <div className="partner-empty"><h2>No partners yet</h2><p>Add a partner to issue their first API key.</p></div>}
      </section>
      <section className="partner-detail" aria-label={creating ? "New partner" : "Selected partner"}>
        {creating ? <CreatePartner scopes={list.scopes} onCancel={() => setCreating(false)} onCreated={id => { setCreating(false); void load(id); }}/>
          : selected ? <PartnerDetail key={selected.id} client={selected} scopes={list.scopes} mcpUrl={mcpUrl} onChanged={() => void load(selected.id)}/>
          : <div className="partner-empty"><h2>Select a partner</h2><p>Choose a partner to manage their permissions, keys and activity.</p></div>}
      </section>
    </div>
  </main>;
}

function ConnectionGuide({ mcpUrl }: { mcpUrl: string }) {
  return <details className="partner-guide catalog-panel">
    <summary>How partners connect</summary>
    <ol>
      <li>Add the partner here, choose what they may do, and issue a key. Send the key privately: it is shown only once.</li>
      <li>The partner adds a remote MCP server to their agent with the address <code>{mcpUrl}</code> and the header <code>Authorization: Bearer &lt;their key&gt;</code>.</li>
      <li>Their agent can then search and update the catalog within the permissions you granted. Every call appears in the partner’s activity below.</li>
    </ol>
    <p>Claude Code example: <code>claude mcp add --transport http dharmik {mcpUrl} --header &quot;Authorization: Bearer dmk_…&quot;</code></p>
  </details>;
}

function ScopePicker({ scopes, value, onChange, disabled }: { scopes: Record<string, string>; value: string[]; onChange: (next: string[]) => void; disabled?: boolean }) {
  return <fieldset className="scope-picker" disabled={disabled}><legend>What this partner’s agents may do</legend>
    {Object.entries(scopes).map(([scope, description]) => <label key={scope} className={`scope-option${sensitiveScopes.has(scope) ? " is-sensitive" : ""}`}>
      <input type="checkbox" checked={value.includes(scope)} onChange={e => onChange(e.target.checked ? [...value, scope] : value.filter(s => s !== scope))}/>
      <span><strong>{scope}</strong><small>{description}{sensitiveScopes.has(scope) ? " · Grant only when needed." : ""}</small></span>
    </label>)}
  </fieldset>;
}

function CreatePartner({ scopes, onCreated, onCancel }: { scopes: Record<string, string>; onCreated: (id: string) => void; onCancel: () => void }) {
  const [name, setName] = useState(""), [email, setEmail] = useState(""), [notes, setNotes] = useState("");
  const [chosen, setChosen] = useState<string[]>(["catalog:read"]), [rate, setRate] = useState(60);
  const [saving, setSaving] = useState(false), [error, setError] = useState("");
  async function submit(event: FormEvent) {
    event.preventDefault(); setSaving(true); setError("");
    try {
      const client = await request<ApiClient>("/api/warehouse/api-clients", { method: "POST", body: JSON.stringify({ name, contact_email: email, notes, scopes: chosen, rate_limit_per_minute: rate }) });
      onCreated(client.id);
    } catch (e) { setError((e as Error).message); } finally { setSaving(false); }
  }
  return <form className="partner-form" onSubmit={submit}><h2>Add a partner</h2>
    <div className="form-grid">
      <label className="full">Partner name<input required minLength={2} maxLength={100} value={name} onChange={e => setName(e.target.value)} placeholder="Company or team name"/></label>
      <label>Contact email<input type="email" maxLength={254} value={email} onChange={e => setEmail(e.target.value)}/></label>
      <label>Calls per minute<input type="number" min={5} max={600} required value={rate} onChange={e => setRate(Number(e.target.value))}/></label>
      <label className="full">Internal notes<textarea maxLength={1000} rows={2} value={notes} onChange={e => setNotes(e.target.value)}/></label>
    </div>
    <ScopePicker scopes={scopes} value={chosen} onChange={setChosen} disabled={saving}/>
    {error && <p className="alert" role="alert">{error}</p>}
    <div className="partner-actions"><button type="button" className="secondary" onClick={onCancel} disabled={saving}>Cancel</button><button className="primary" disabled={saving}>{saving ? "Adding…" : "Add partner"}</button></div>
  </form>;
}

function PartnerDetail({ client, scopes, mcpUrl, onChanged }: { client: ApiClient; scopes: Record<string, string>; mcpUrl: string; onChanged: () => void }) {
  const [form, setForm] = useState({ name: client.name, contact_email: client.contact_email, notes: client.notes, scopes: client.scopes, rate_limit_per_minute: client.rate_limit_per_minute });
  const [saving, setSaving] = useState(false), [error, setError] = useState(""), [notice, setNotice] = useState("");
  const [label, setLabel] = useState(""), [issued, setIssued] = useState<IssuedKey | null>(null);
  // After a save (new version), show the stored values.
  useEffect(() => { setForm({ name: client.name, contact_email: client.contact_email, notes: client.notes, scopes: client.scopes, rate_limit_per_minute: client.rate_limit_per_minute }); }, [client.version]); // eslint-disable-line react-hooks/exhaustive-deps
  const dirty = JSON.stringify(form) !== JSON.stringify({ name: client.name, contact_email: client.contact_email, notes: client.notes, scopes: client.scopes, rate_limit_per_minute: client.rate_limit_per_minute });

  async function patch(body: object, message: string) {
    setSaving(true); setError(""); setNotice("");
    try { await request(`/api/warehouse/api-clients/${client.id}`, { method: "PATCH", body: JSON.stringify({ version: client.version, ...body }) }); setNotice(message); onChanged(); }
    catch (e) { setError((e as Error).message); } finally { setSaving(false); }
  }
  async function issue(event: FormEvent) {
    event.preventDefault(); setSaving(true); setError(""); setNotice("");
    try { setIssued(await request<IssuedKey>(`/api/warehouse/api-clients/${client.id}/keys`, { method: "POST", body: JSON.stringify({ label }) })); setLabel(""); }
    catch (e) { setError((e as Error).message); } finally { setSaving(false); }
  }
  async function revoke(keyId: string, prefix: string) {
    if (!window.confirm(`Revoke key ${prefix}…? Agents using it stop working immediately. This cannot be undone.`)) return;
    setSaving(true); setError(""); setNotice("");
    try { await request(`/api/warehouse/api-clients/${client.id}/keys/${keyId}`, { method: "DELETE" }); setNotice("Key revoked."); onChanged(); }
    catch (e) { setError((e as Error).message); } finally { setSaving(false); }
  }

  return <div className="partner-detail-body">
    <div className="partner-detail-top"><div><h2>{client.name}</h2><p>Added {when(client.created_at)} · Updated {when(client.updated_at)}</p></div>
      {client.status === "active"
        ? <button className="quiet-danger" disabled={saving} onClick={() => { if (window.confirm(`Suspend ${client.name}? All of their keys stop working until you reactivate them.`)) void patch({ status: "suspended" }, "Partner suspended. Their keys no longer work."); }}>Suspend access</button>
        : <button className="secondary" disabled={saving} onClick={() => void patch({ status: "active" }, "Partner reactivated.")}>Reactivate</button>}
    </div>
    {client.status === "suspended" && <p className="alert">Suspended: this partner’s keys are refused until you reactivate them.</p>}
    {error && <p className="alert" role="alert">{error}</p>}
    {notice && <p className="success" role="status">{notice}</p>}

    {issued && <div className="issued-key" role="status"><h3>New key for {client.name}</h3><p>Copy it now and send it to the partner privately. It will not be shown again.</p>
      <code>{issued.key}</code>
      <div className="partner-actions"><button type="button" className="primary" onClick={() => void navigator.clipboard.writeText(issued.key)}>Copy key</button><button type="button" className="secondary" onClick={() => void navigator.clipboard.writeText(`claude mcp add --transport http dharmik ${mcpUrl} --header "Authorization: Bearer ${issued.key}"`)}>Copy Claude Code command</button><button type="button" className="secondary" onClick={() => { setIssued(null); onChanged(); }}>Done</button></div>
    </div>}

    <section className="partner-section"><h3>API keys</h3>
      <div className="table-wrap"><table><thead><tr><th>Key</th><th>Label</th><th>Created</th><th>Last used</th><th></th></tr></thead><tbody>
        {client.keys.length ? client.keys.map(key => <tr key={key.id} className={key.revoked_at ? "is-revoked" : ""}><td><code>{key.prefix}…</code></td><td>{key.label || "—"}</td><td>{when(key.created_at)}</td><td>{key.revoked_at ? `Revoked ${when(key.revoked_at)}` : when(key.last_used_at)}</td><td>{!key.revoked_at && <button className="quiet-danger" disabled={saving} onClick={() => void revoke(key.id, key.prefix)}>Revoke</button>}</td></tr>)
          : <tr><td colSpan={5}>No keys yet. Issue one below.</td></tr>}
      </tbody></table></div>
      <form className="issue-key" onSubmit={issue}><label>Key label (optional)<input maxLength={60} value={label} onChange={e => setLabel(e.target.value)} placeholder="e.g. Production agent"/></label><button className="primary" disabled={saving || client.status !== "active"}>Issue new key</button></form>
    </section>

    <form className="partner-section" onSubmit={e => { e.preventDefault(); void patch(form, "Changes saved. New permissions apply to the partner’s next request."); }}>
      <h3>Details and permissions</h3>
      <div className="form-grid">
        <label className="full">Partner name<input required minLength={2} maxLength={100} value={form.name} onChange={e => setForm({ ...form, name: e.target.value })}/></label>
        <label>Contact email<input type="email" maxLength={254} value={form.contact_email} onChange={e => setForm({ ...form, contact_email: e.target.value })}/></label>
        <label>Calls per minute<input type="number" min={5} max={600} required value={form.rate_limit_per_minute} onChange={e => setForm({ ...form, rate_limit_per_minute: Number(e.target.value) })}/></label>
        <label className="full">Internal notes<textarea maxLength={1000} rows={2} value={form.notes} onChange={e => setForm({ ...form, notes: e.target.value })}/></label>
      </div>
      <ScopePicker scopes={scopes} value={form.scopes} onChange={next => setForm({ ...form, scopes: next })} disabled={saving}/>
      <div className="partner-actions"><small>{dirty ? "Unsaved changes" : "Saved"}</small><button className="primary" disabled={saving || !dirty}>{saving ? "Saving…" : "Save changes"}</button></div>
    </form>

    <PartnerActivity clientId={client.id}/>
  </div>;
}

function PartnerActivity({ clientId }: { clientId: string }) {
  const [data, setData] = useState<ApiActivityPage | null>(null), [writesOnly, setWritesOnly] = useState(false), [page, setPage] = useState(1);
  const [error, setError] = useState(""), [revision, setRevision] = useState(0);
  useEffect(() => {
    const controller = new AbortController(); setError("");
    request<ApiActivityPage>(`/api/warehouse/api-activity?client_id=${clientId}&writes_only=${writesOnly}&page=${page}`, { signal: controller.signal })
      .then(result => { if (!controller.signal.aborted) setData(result); })
      .catch(e => { if (!controller.signal.aborted) setError((e as Error).message); });
    return () => controller.abort();
  }, [clientId, writesOnly, page, revision]);
  return <section className="partner-section"><div className="partner-activity-head"><h3>Activity</h3><label className="checkbox-field"><input type="checkbox" checked={writesOnly} onChange={e => { setWritesOnly(e.target.checked); setPage(1); }}/>Changes only</label><button className="secondary" onClick={() => setRevision(r => r + 1)}>Refresh</button></div>
    {error && <p className="alert" role="alert">{error}</p>}
    <div className="table-wrap"><table><thead><tr><th>When</th><th>Action</th><th>Item</th><th>Result</th></tr></thead><tbody>
      {data?.items.length ? data.items.map(item => <tr key={item.id}><td>{when(item.at)}</td><td>{item.tool}{item.write && <span className="activity-write">change</span>}</td><td>{item.target || "—"}</td><td className={item.ok ? "activity-ok" : "activity-failed"}>{item.ok ? "Done" : item.error || "Failed"}</td></tr>)
        : <tr><td colSpan={4}>{data ? "No activity yet." : "Loading activity…"}</td></tr>}
    </tbody></table></div>
    {data && data.total > data.page_size && <nav className="partner-pagination" aria-label="Activity pages"><button disabled={page <= 1} onClick={() => setPage(p => p - 1)}>Previous</button><span>Page {page}</span><button disabled={page * data.page_size >= data.total} onClick={() => setPage(p => p + 1)}>Next</button></nav>}
    <p className="fine-print">Activity is kept for 180 days.</p>
  </section>;
}
