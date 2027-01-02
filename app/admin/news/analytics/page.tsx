"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { supabaseBrowser } from "../../../lib/cw/browser";
import { useAuth } from "../../../providers";
import { SectionTitle } from "../../../components/ui/Section";
import { inputCls } from "../../../components/ui/auth-ui";
import { EyeIcon } from "../../../components/news/ViewBadge";
import {
  AreaChart, BarList, Donut, HourBars, Kpi, GOLD, SKY, countryName, fullLabel, refLabel, shortLabel, type Pt,
} from "../../../components/admin/news/charts";

const PRESETS: [string, string][] = [
  ["today", "Today"], ["yesterday", "Yesterday"], ["7d", "7 days"], ["30d", "30 days"], ["90d", "90 days"],
  ["month", "This month"], ["year", "This year"], ["all", "All time"], ["date", "Single date"], ["custom", "Custom range"],
];
const BUCKETS: [string, string][] = [["auto", "Auto"], ["hour", "Hour"], ["day", "Day"], ["week", "Week"], ["month", "Month"], ["year", "Year"]];

const today = () => new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Dhaka" });
const addDays = (s: string, n: number) => {
  const d = new Date(`${s}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};
const diffDays = (a: string, b: string) => Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 86400000);

function resolve(preset: string, cf: string, ct: string, day: string, bucketSel: string) {
  const t = today();
  let from: string | null = null, to = t;
  if (preset === "today") from = t;
  else if (preset === "yesterday") from = to = addDays(t, -1);
  else if (preset === "7d") from = addDays(t, -6);
  else if (preset === "30d") from = addDays(t, -29);
  else if (preset === "90d") from = addDays(t, -89);
  else if (preset === "month") from = `${t.slice(0, 8)}01`;
  else if (preset === "year") from = `${t.slice(0, 4)}-01-01`;
  else if (preset === "date") from = to = day || t;
  else if (preset === "custom") { from = cf || t; to = ct || t; }
  const span = from ? diffDays(from, to) + 1 : 9999;
  const auto = preset === "all" ? "month" : span <= 2 ? "hour" : span <= 92 ? "day" : span <= 1100 ? "month" : "year";
  let bucket = bucketSel === "auto" ? auto : bucketSel;
  if (bucket === "hour" && span > 7) bucket = "day";
  return { from, to, bucket, span };
}

export default function NewsAnalytics() {
  const { can, loading } = useAuth();
  const [preset, setPreset] = useState("30d");
  const [cf, setCf] = useState("");
  const [ct, setCt] = useState("");
  const [day, setDay] = useState(today());
  const [bucketSel, setBucketSel] = useState("auto");
  const [article, setArticle] = useState("");
  const [articles, setArticles] = useState<any[]>([]);
  const [life, setLife] = useState<number | null>(null);
  const [data, setData] = useState<any>(null);
  const [prev, setPrev] = useState<any>(null);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [ver, setVer] = useState(0);
  const [showViews, setShowViews] = useState(true);
  const [showVisitors, setShowVisitors] = useState(true);

  const r = useMemo(() => resolve(preset, cf, ct, day, bucketSel), [preset, cf, ct, day, bucketSel]);

  useEffect(() => {
    supabaseBrowser().from("news_articles").select("id,title,status,slug").order("created_at", { ascending: false }).limit(300)
      .then(({ data }) => setArticles(data ?? []));
  }, []);

  const load = useCallback(async () => {
    setBusy(true); setErr("");
    const sb = supabaseBrowser();
    const args = { p_from: r.from, p_to: r.to, p_article: article || null, p_bucket: r.bucket };
    const cur = await sb.rpc("news_stats", args);
    if (cur.error) { setErr(cur.error.message); setBusy(false); return; }
    setData(cur.data); setVer((v) => v + 1);
    if (r.from) {
      const pv = await sb.rpc("news_stats", { p_from: addDays(r.from, -r.span), p_to: addDays(r.from, -1), p_article: article || null, p_bucket: "year" });
      setPrev(pv.error ? null : pv.data);
    } else setPrev(null);
    if (article) {
      const { data: st } = await sb.from("news_article_stats").select("views").eq("article_id", article).maybeSingle();
      setLife(Number(st?.views ?? 0));
    } else setLife(null);
    setBusy(false);
  }, [r.from, r.to, r.bucket, r.span, article]);
  useEffect(() => { load(); }, [load]);

  if (loading) return null;
  if (!can("news")) return <p className="text-sm text-muted">You do not have the News permission.</p>;

  const pts: Pt[] = data?.series ?? [];
  const totals = data?.totals ?? { views: 0, visitors: 0 };
  const days = Math.max(1, r.from ? r.span : data?.from ? diffDays(data.from, data.to) + 1 : 1);
  const best = pts.reduce((b, p) => (p.views > (b?.views ?? -1) ? p : b), null as Pt | null);
  const sel = articles.find((a) => a.id === article);

  const refs = (() => {
    const m = new Map<string, number>();
    (data?.referrers ?? []).forEach((x: any) => m.set(refLabel(x.k), (m.get(refLabel(x.k)) ?? 0) + x.v));
    return [...m.entries()].sort((a, b) => b[1] - a[1]).slice(0, 8).map(([k, v]) => ({ k, label: k, v }));
  })();
  const DEV: Record<string, string> = { mobile: GOLD, desktop: SKY, tablet: "#a78bfa" };
  const devices = (data?.devices ?? []).map((d: any) => ({ k: d.k, v: d.v, color: DEV[d.k] ?? "#888" }));
  const countries = (data?.countries ?? []).map((c: any) => ({ k: c.k, label: countryName(c.k), v: c.v }));
  const top = (data?.top ?? []).map((t: any) => ({ k: t.id, label: t.title, v: t.views, sub: `${t.visitors} visitors` }));
  const chip = (on: boolean) => `px-3 py-1.5 text-xs font-bold uppercase tracking-wider ${on ? "cw-btn-gold" : "cw-btn-ghost"}`;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <SectionTitle title="News Analytics" />
        <Link href="/admin/news" className="cw-btn-ghost mb-4 px-4 py-2 text-xs font-bold uppercase tracking-wider">← All news</Link>
      </div>

      {/* filters */}
      <div className="cw-panel space-y-3 p-4">
        <div className="flex flex-wrap gap-2">
          {PRESETS.map(([id, label]) => <button key={id} onClick={() => setPreset(id)} className={chip(preset === id)}>{label}</button>)}
        </div>
        <div className="flex flex-wrap items-end gap-3">
          {preset === "date" && (
            <label className="text-[11px] font-bold uppercase tracking-wider text-muted">Date
              <input type="date" value={day} max={today()} onChange={(e) => setDay(e.target.value)} className={`${inputCls} mt-1`} />
            </label>
          )}
          {preset === "custom" && (
            <>
              <label className="text-[11px] font-bold uppercase tracking-wider text-muted">From
                <input type="date" value={cf} max={today()} onChange={(e) => setCf(e.target.value)} className={`${inputCls} mt-1`} />
              </label>
              <label className="text-[11px] font-bold uppercase tracking-wider text-muted">To
                <input type="date" value={ct} max={today()} onChange={(e) => setCt(e.target.value)} className={`${inputCls} mt-1`} />
              </label>
            </>
          )}
          <div>
            <p className="mb-1 text-[11px] font-bold uppercase tracking-wider text-muted">Group by</p>
            <div className="flex flex-wrap gap-1.5">
              {BUCKETS.map(([id, label]) => (
                <button key={id} disabled={id === "hour" && r.span > 7} onClick={() => setBucketSel(id)}
                  className={`${chip(bucketSel === id)} disabled:opacity-30`}>{label}</button>
              ))}
            </div>
          </div>
          <label className="min-w-[220px] flex-1 text-[11px] font-bold uppercase tracking-wider text-muted">News
            <select value={article} onChange={(e) => setArticle(e.target.value)} className={`${inputCls} mt-1 normal-case tracking-normal`}>
              <option value="">All news (whole site)</option>
              {articles.map((a) => <option key={a.id} value={a.id}>{a.title}</option>)}
            </select>
          </label>
        </div>
        {busy && <p className="animate-pulse text-xs text-gold">Loading...</p>}
        {err && <p className="text-xs font-semibold text-live">{err}</p>}
      </div>

      {sel && (
        <div className="cw-panel flex flex-wrap items-center justify-between gap-3 p-4">
          <div className="min-w-0">
            <p className="text-[11px] font-bold uppercase tracking-widest text-gold">Single news</p>
            <p className="truncate font-display text-2xl font-bold uppercase">{sel.title}</p>
          </div>
          <div className="flex items-center gap-4 text-sm">
            <span className="inline-flex items-center gap-1.5 font-semibold"><EyeIcon className="h-5 w-5 text-gold" /> {(life ?? 0).toLocaleString("en-US")} <span className="text-muted">all-time views</span></span>
            {sel.status === "published" && <Link href={`/news/${sel.slug}`} className="cw-btn-ghost px-3 py-1.5 text-xs font-bold uppercase">Open ↗</Link>}
            <button onClick={() => setArticle("")} className="cw-btn-ghost px-3 py-1.5 text-xs font-bold uppercase">Whole site</button>
          </div>
        </div>
      )}

      {/* KPIs */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Kpi label="Views" value={totals.views} prev={prev ? prev.totals.views : null} hint={r.from ? `vs previous ${r.span} day${r.span > 1 ? "s" : ""}` : undefined} />
        <Kpi label="Visitors" value={totals.visitors} prev={prev ? prev.totals.visitors : null} hint="daily unique" />
        <Kpi label={r.bucket === "hour" ? "Avg / hour" : "Avg / day"} value={Math.round(totals.views / (r.bucket === "hour" ? Math.max(1, pts.length) : days))} />
        <Kpi label="Best period" value={best?.views ?? 0} hint={best && best.views ? shortLabel(best.t, r.bucket) : "no views yet"} />
      </div>

      {/* chart */}
      <div className="cw-panel space-y-3 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-xs font-bold uppercase tracking-widest text-gold">
            {r.bucket === "hour" ? "Views by hour" : r.bucket === "day" ? "Views by day" : r.bucket === "week" ? "Views by week" : r.bucket === "month" ? "Views by month" : "Views by year"}
            {data?.from && <span className="ml-2 font-normal normal-case tracking-normal text-muted">{fullLabel(`${data.from}T00:00`, "day")} → {fullLabel(`${data.to}T00:00`, "day")}</span>}
          </h3>
          <div className="flex gap-2">
            <button onClick={() => setShowViews((v) => !v)} className={`${chip(showViews)}`}><span className="mr-1.5 inline-block h-2 w-2 rounded-full" style={{ background: GOLD }} />Views</button>
            <button onClick={() => setShowVisitors((v) => !v)} className={`${chip(showVisitors)}`}><span className="mr-1.5 inline-block h-2 w-2 rounded-full" style={{ background: SKY }} />Visitors</button>
          </div>
        </div>
        {data && <AreaChart key={ver} pts={pts} bucket={r.bucket} showViews={showViews} showVisitors={showVisitors} />}
        {data && totals.views === 0 && <p className="text-center text-sm text-muted">No views in this period.</p>}
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <div className="cw-panel space-y-3 p-4">
          <h3 className="text-xs font-bold uppercase tracking-widest text-gold">Peak hours</h3>
          <HourBars key={ver} hours={data?.hours ?? Array(24).fill(0)} />
        </div>
        <div className="cw-panel space-y-3 p-4">
          <h3 className="text-xs font-bold uppercase tracking-widest text-gold">Devices</h3>
          <Donut key={ver} data={devices} />
        </div>
        <div className="cw-panel space-y-3 p-4">
          <h3 className="text-xs font-bold uppercase tracking-widest text-gold">Where readers come from</h3>
          <BarList key={ver} items={refs} />
        </div>
        <div className="cw-panel space-y-3 p-4">
          <h3 className="text-xs font-bold uppercase tracking-widest text-gold">Countries</h3>
          <BarList key={ver} items={countries} />
        </div>
      </div>

      {!article && (
        <div className="cw-panel space-y-3 p-4">
          <h3 className="text-xs font-bold uppercase tracking-widest text-gold">Top news (click one to see only its numbers)</h3>
          <BarList key={ver} items={top} onClick={(id) => setArticle(id)} />
        </div>
      )}
    </div>
  );
}