"use client";
import { request } from "../lib/api";
import { useStoreUrl } from "./app-shell";
import { Feedback, day, useAction, useResource } from "./ops-shared";

type Contact = { id: string; channel: "whatsapp" | "email"; contact: string; status: "waiting" | "sending" | "failed"; created_at: string };
type Group = { product_id: number; name: string; sku: string; available: boolean; contacts: Contact[] };
type Requests = { items: Group[]; waiting: number; automatic: { whatsapp: boolean; email: boolean } };

/** Customers who asked to be told when a sold-out product is back. */
export function RestockPanel() {
  const { data, setData, error, reload } = useResource<Requests>("/api/warehouse/restock-alerts");
  const storeUrl = useStoreUrl(), action = useAction();
  const update = (path: string, method: string, notice: string) => action.run(async () => setData(await request<Requests>(`/api/warehouse/restock-alerts/${path}`, { method })), notice);
  function link(group: Group, contact: Contact) {
    const text = `Hello! ${group.name} is back in stock at Dharmik Foods: ${storeUrl.replace(/\/$/, "")}/products/${group.product_id}`;
    return contact.channel === "whatsapp" ? `https://wa.me/${contact.contact.replace(/\D/g, "")}?text=${encodeURIComponent(text)}`
      : `mailto:${contact.contact}?subject=${encodeURIComponent(`Back in stock: ${group.name}`)}&body=${encodeURIComponent(text)}`;
  }
  const { whatsapp, email } = data?.automatic || { whatsapp: false, email: false };
  const how = whatsapp && email ? "Messages go out by themselves when stock returns. Any that fail stay here."
    : whatsapp || email ? `${whatsapp ? "WhatsApp messages" : "Emails"} go out by themselves when stock returns. Send the ${whatsapp ? "emails" : "WhatsApp messages"} yourself, then mark them as told.`
    : "Automatic messages aren't set up yet. When a product is back, message each customer and mark them as told.";
  return <section className="catalog-panel ops-card"><h2>Waiting for stock{data?.waiting ? ` (${data.waiting})` : ""}</h2>
    {error && <p className="alert" role="alert">{error} <button onClick={reload}>Try again</button></p>}
    <Feedback error={action.error} notice={action.notice}/>
    {data && (data.items.length === 0 ? <p className="ops-muted">Nobody is waiting for a product right now.</p> : <>
      <p className="ops-muted">{how}</p>
      <div className="table-wrap"><table><thead><tr><th>Product</th><th>Customer</th><th>Asked on</th><th/></tr></thead><tbody>{data.items.flatMap(group => group.contacts.map((contact, index) => <tr key={contact.id}>
        <td>{index === 0 && <><strong>{group.name}</strong><small>{group.sku}</small><span className={`ops-pill tone-${group.available ? "ok" : "muted"}`}>{group.available ? "Back in stock" : "Sold out"}</span></>}</td>
        <td>{contact.contact}{contact.status === "failed" && <span className="ops-flag">The automatic message didn&apos;t go through</span>}</td><td>{day(contact.created_at)}</td>
        <td className="ops-row-actions">{group.available && contact.status !== "sending" && <><a className="secondary" href={link(group, contact)} target="_blank" rel="noopener noreferrer">{contact.channel === "whatsapp" ? "Message" : "Email"}</a><button className="secondary" disabled={action.busy} onClick={() => void update(`${contact.id}/contacted`, "POST", "Marked as told.")}>Mark as told</button></>}
          <button className="secondary" disabled={action.busy} aria-label={`Remove ${contact.contact}`} onClick={() => { if (window.confirm(`Remove ${contact.contact} from the list? They won't be told when this is back.`)) void update(contact.id, "DELETE", "Removed."); }}>Remove</button></td></tr>))}</tbody></table></div></>)}
  </section>;
}
