"use client";
import { useRef, useState } from "react";
import { uploadImage } from "./image-upload";
import { useStoreUrl } from "./app-shell";

const most = 7; // One main photo and six more.

/** Drop, pick or photograph; the first photo is the one shoppers see in lists. */
export function PhotoTiles({ photos, onChange, onUploading, disabled }: { photos: string[]; onChange: (change: (photos: string[]) => string[]) => void; onUploading: (previews: string[]) => void; disabled: boolean }) {
  const store = useStoreUrl(), input = useRef<HTMLInputElement>(null);
  const [waiting, setWaiting] = useState(0), [over, setOver] = useState(false), [message, setMessage] = useState("");
  const room = most - photos.length;

  async function add(list: FileList | null) {
    if (!list?.length || waiting || disabled) return;
    const files = [...list], usable = files.filter(file => /^image\/(jpeg|png|webp)$/.test(file.type) && file.size <= 8 * 1024 * 1024).slice(0, room);
    const problems = files.length > usable.length ? [room < files.length ? `Only ${most} photos fit on one product.` : "Some files were left out. Use JPG, PNG or WebP photos up to 8 MB."] : [];
    let previews = usable.map(file => URL.createObjectURL(file));
    setMessage(""); setWaiting(usable.length); onUploading(previews);
    for (const file of usable) {
      try { const { url } = await uploadImage(file); onChange(current => current.includes(url) ? current : [...current, url]); }
      catch (error) { problems.push(`${file.name}: ${(error as Error).message}`); }
      URL.revokeObjectURL(previews[0]); previews = previews.slice(1);
      setWaiting(previews.length); onUploading(previews);
    }
    setMessage(problems.join(" "));
  }

  return <div className={`pt${over ? " is-over" : ""}`} onDragOver={event => { event.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)} onDrop={event => { event.preventDefault(); setOver(false); void add(event.dataTransfer.files); }}>
    {photos.length > 0 && <ul>{photos.map((photo, index) => <li key={photo}><img src={photo.startsWith("/") ? `${store}${photo}` : photo} alt={index ? `Photo ${index + 1}` : "Main photo"} />
      {index === 0 ? <b>Main photo</b> : <button type="button" disabled={disabled} onClick={() => onChange(current => [photo, ...current.filter(item => item !== photo)])}>Make main</button>}
      <button type="button" className="pt-remove" aria-label={`Remove ${index ? `photo ${index + 1}` : "main photo"}`} disabled={disabled} onClick={() => onChange(current => current.filter(item => item !== photo))}>×</button></li>)}</ul>}
    {room > 0 && <button type="button" className="pt-add" id={photos.length ? "pe-gallery_images" : undefined} data-key={photos.length ? "gallery_images" : undefined} disabled={disabled || waiting > 0} onClick={() => input.current?.click()}><span aria-hidden="true">+</span><strong>{waiting ? "Uploading…" : photos.length ? "Add more photos" : "Add photos"}</strong><small>Tap to choose or take a photo, or drop files here</small></button>}
    <input ref={input} type="file" hidden multiple accept="image/jpeg,image/png,image/webp" onChange={event => { void add(event.target.files); event.target.value = ""; }} />
    {message && <p role="alert">{message}</p>}
  </div>;
}
