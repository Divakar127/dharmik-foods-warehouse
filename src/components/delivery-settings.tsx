"use client";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import type { DeliverySettings as Settings } from "../shared/experience";
import { request } from "../lib/api";

export function DeliverySettings() {
 const [settings,setSettings]=useState<Settings|null>(null);
 const [pin,setPin]=useState(""),[label,setLabel]=useState("");
 const [busy,setBusy]=useState(false),[error,setError]=useState(""),[notice,setNotice]=useState("");
 const load=useCallback(async()=>{
  setBusy(true);setError("");setNotice("");
  try {setSettings(await request<Settings>("/api/warehouse/delivery"));}
  catch(e){setError((e as Error).message);}
  finally{setBusy(false);}
 },[]);
 useEffect(()=>{void load();},[load]);

 function addArea(){
  if(!settings)return;
  setError("");setNotice("");
  if(!/^[1-9]\d{5}$/.test(pin)){setError("Enter a valid six-digit PIN code.");return;}
  if(label.trim().length<2||label.trim().length>80||/[,\r\n]/.test(label)){setError("Enter an area name of 2–80 characters without commas.");return;}
  if(settings.areas.some(a=>a.pincode===pin)){setError("This PIN code is already in the list.");return;}
  if(settings.areas.length>=1000){setError("You can configure up to 1,000 PIN codes.");return;}
  setSettings({...settings,areas:[...settings.areas,{pincode:pin,label:label.trim(),enabled:true}]});
  setPin("");setLabel("");setNotice("PIN code added to the list. Save delivery areas to make it available.");
 }

 async function save(e:FormEvent){
  e.preventDefault();if(!settings)return;
  if(pin||label){setError("Add the PIN code above, or clear both entry fields before saving.");return;}
  setBusy(true);setError("");setNotice("");
  try{
   setSettings(await request<Settings>("/api/warehouse/delivery",{method:"POST",body:JSON.stringify(settings)}));
   setNotice("Delivery areas saved. Only listed, enabled PIN codes can receive delivery while delivery is active.");
  }catch(e){setError((e as Error).message);}
  finally{setBusy(false);}
 }

 return <section className="catalog-panel delivery-settings">
  <h2>Delivery areas</h2>
  <p>Enter the PIN codes you serve. Every unlisted or disabled PIN code is unavailable. Save your changes to publish them.</p>
  {error&&<p className="alert" role="alert">{error} <button type="button" className="secondary" disabled={busy} onClick={()=>void load()}>Reload saved settings</button></p>}
  {notice&&<p className="success" role="status">{notice}</p>}
  {busy&&!settings&&<p role="status">Loading delivery areas…</p>}
  {settings&&<form onSubmit={save}><fieldset disabled={busy}>
   <label className="checkbox-field"><input type="checkbox" checked={settings.enabled} onChange={e=>{setSettings({...settings,enabled:e.target.checked});setNotice("");}}/>Delivery is active</label>
   <p>Turn this off to pause delivery in every area.</p>
   <div className="form-grid">
    <label htmlFor="new-delivery-pin">PIN code<input id="new-delivery-pin" inputMode="numeric" autoComplete="off" maxLength={6} placeholder="6-digit PIN code" value={pin} onChange={e=>setPin(e.target.value.replace(/\D/g,""))}/></label>
    <label htmlFor="new-delivery-label">Area name<input id="new-delivery-label" maxLength={80} placeholder="Area or locality" value={label} onChange={e=>setLabel(e.target.value)}/></label>
   </div>
   <button type="button" className="secondary" onClick={addArea}>Add PIN code</button>
   <div className="table-wrap"><table><caption>Configured delivery PIN codes ({settings.areas.length})</caption>
    <thead><tr><th scope="col">PIN code</th><th scope="col">Area</th><th scope="col">Delivery</th><th scope="col">Action</th></tr></thead>
    <tbody>{settings.areas.map(area=><tr key={area.pincode}>
     <td>{area.pincode}</td><td>{area.label}</td>
     <td><label className="checkbox-field"><input type="checkbox" checked={area.enabled} aria-label={`Delivery for ${area.pincode}`} onChange={e=>{setSettings({...settings,areas:settings.areas.map(a=>a.pincode===area.pincode?{...a,enabled:e.target.checked}:a)});setNotice("");}}/>{area.enabled?"Enabled":"Disabled"}</label></td>
     <td><button type="button" className="secondary" aria-label={`Remove PIN code ${area.pincode}`} onClick={()=>{setSettings({...settings,areas:settings.areas.filter(a=>a.pincode!==area.pincode)});setNotice("");}}>Remove</button></td>
    </tr>)}</tbody>
   </table>{!settings.areas.length&&<p className="empty">No PIN codes added. Delivery is unavailable until you add an area, enable delivery and save.</p>}</div>
   <button className="primary">{busy?"Saving…":"Save delivery areas"}</button>
  </fieldset></form>}
 </section>;
}
