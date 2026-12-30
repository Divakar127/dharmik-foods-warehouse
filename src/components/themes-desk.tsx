"use client";
import { useState } from "react";
import { request } from "../lib/api";
import { SeasonLogo } from "../shared/season-logo";
import { Garland, seasonOf, seasons, type Season, type SeasonId } from "../shared/seasons";
import { useStoreUrl } from "./app-shell";
import { Feedback, Heading, useAction, useResource, when } from "./ops-shared";

type Live = { theme: string; updated_at: string | null };
const groups: { kind: Season["kind"]; title: string }[] = [{ kind: "normal", title: "Everyday" }, { kind: "festival", title: "Festivals and occasions" }, { kind: "season", title: "Seasons" }];

/** One switch for the whole store: turning a look on replaces the one before it, straight away. */
export function ThemesDesk() {
  const { data, setData, error, loading, reload } = useResource<Live>("/api/warehouse/theme");
  const [saving, setSaving] = useState<SeasonId | null>(null);
  const action = useAction(), store = useStoreUrl();
  const live = data && seasonOf(data.theme);
  async function choose(season: Season) {
    setSaving(season.id);
    await action.run(async () => setData(await request<Live>("/api/warehouse/theme", { method: "PUT", body: JSON.stringify({ theme: season.id }) })),
      season.id === "default" ? "The store is back to its normal look." : `${season.name} is live on the store. Pages that are already open change within a minute or so.`);
    setSaving(null);
  }
  return <main className="ops-page">
    <Heading eyebrow="STORE" title="Store themes" text="Turn a look on and the store changes its colours, logo and decorations straight away. Only one look is on at a time."/>
    <Feedback error={action.error} notice={action.notice}/>
    {error && <p className="alert" role="alert">{error} <button onClick={reload}>Try again</button></p>}
    {loading && !data && <p className="empty" role="status">Loading…</p>}
    {live && <>
      <p className="themes-live"><span>On the store now</span><strong>{live.name}</strong>{data.updated_at && <small>since {when(data.updated_at)}</small>}</p>
      {groups.map(group => <section key={group.kind} className="themes-group" aria-label={group.title}><h2>{group.title}</h2><div className="themes-grid">
        {seasons.filter(season => season.kind === group.kind).map(season => {
          const on = season.id === live.id, normal = season.id === "default";
          return <article key={season.id} className={`theme-card${on ? " is-on" : ""}`}>
            <Sample season={season}/>
            <div className="theme-card-body"><div><h3>{season.name}</h3><p>{season.look}</p><small>{season.when}</small></div>
              <button type="button" role="switch" aria-checked={on} aria-label={`${season.name} look`} className="theme-switch" disabled={action.busy || (on && normal)} aria-busy={saving === season.id} onClick={() => void choose(on ? seasons[0] : season)}><span/></button></div>
            <div className="theme-card-foot"><span>{saving === season.id ? "Changing…" : on ? "On" : "Off"}</span><a href={`${store}/?preview_theme=${season.id}`} target="_blank" rel="noopener noreferrer" aria-label={`Preview ${season.name} on the store`}>Preview</a></div>
          </article>;
        })}
      </div></section>)}
    </>}
  </main>;
}

/** The top of the store in miniature, drawn with the same logo artwork and colours. */
function Sample({ season }: { season: Season }) {
  return <div className="theme-sample" data-season={season.id} aria-hidden="true">
    <div className="theme-sample-head">{season.id === "default" ? <img src="/brand/dharmik-foods-logo.png" alt="" width={2170} height={725}/> : <SeasonLogo season={season.id} art="/brand/dharmik-foods-logo-cut-640.webp"><img src="/brand/dharmik-foods-logo-cut-640.webp" alt="" width={640} height={214}/></SeasonLogo>}<b/></div>
    <Garland season={season.id}/>
    <div className="theme-sample-page">{season.tamil && <em>{season.greeting}</em>}</div>
  </div>;
}
