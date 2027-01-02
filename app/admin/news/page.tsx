"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { supabaseBrowser } from "../../lib/cw/browser";
import { useAuth } from "../../providers";
import { fmtDate } from "../../lib/cw/format";
import { Badge, EmptyState, SectionTitle } from "../../components/ui/Section";

const TONE: Record<string, "gold" | "live" | "win" | "muted"> = { draft: "muted", published: "win", scheduled: "gold", unpublished: "muted" };

export default function AdminNews() {
  const { can, loading } = useAuth();
  const [list, setList] = useState<any[] | null>(null);
  const [filter, setFilter] = useState("all");

  const load = useCallback(async () => {
    const { data } = await supabaseBrowser().from("news_articles")
      .select("id,slug,title,status,published_at,scheduled_at,created_at,news_categories(name)")
      .order("created_at", { ascending: false }).limit(200);
    setList(data ?? []);
  }, []);
  useEffect(() => { load(); }, [load]);

  async function del(a: any) {
    if (!confirm(`Delete “${a.title}” permanently?`)) return;
    await supabaseBrowser().from("news_articles").delete().eq("id", a.id);
    load();
  }

  if (loading) return null;
  if (!can("news")) return <p className="text-sm text-muted">You do not have the News permission.</p>;

  const shown = (list ?? []).filter((a) => filter === "all" || a.status === filter);
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <SectionTitle title="News" />
        <div className="mb-4 flex gap-2">
          <Link href="/admin/news/analytics" className="cw-btn-ghost px-4 py-2 text-xs font-bold uppercase tracking-wider">Analytics</Link>
          <Link href="/admin/news/new" className="cw-btn-gold px-4 py-2 text-xs font-bold uppercase tracking-wider">+ New article</Link>
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        {["all", "draft", "published", "scheduled", "unpublished"].map((s) => (
          <button key={s} onClick={() => setFilter(s)}
            className={`px-3 py-1.5 text-xs font-bold uppercase tracking-wider ${filter === s ? "cw-btn-gold" : "cw-btn-ghost"}`}>{s}</button>
        ))}
      </div>
      {!list ? <p className="text-sm text-muted">Loading...</p> : shown.length === 0 ? <EmptyState text="No articles." /> : (
        <div className="space-y-3">
          {shown.map((a) => {
            const c = Array.isArray(a.news_categories) ? a.news_categories[0] : a.news_categories;
            return (
              <div key={a.id} className="cw-panel flex flex-wrap items-center justify-between gap-3 p-4">
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge tone={TONE[a.status]}>{a.status}</Badge>
                    {c?.name && <Badge>{c.name}</Badge>}
                  </div>
                  <p className="truncate font-bold">{a.title}</p>
                  <p className="text-xs text-muted">
                    {a.status === "scheduled" ? `Publishes ${fmtDate(a.scheduled_at)}` : a.published_at ? `Published ${fmtDate(a.published_at)}` : `Created ${fmtDate(a.created_at)}`}
                  </p>
                </div>
                <div className="flex gap-2">
                  {a.status === "published" && <Link href={`/news/${a.slug}`} className="cw-btn-ghost px-3 py-1.5 text-xs font-bold uppercase">View</Link>}
                  <Link href={`/admin/news/${a.id}`} className="cw-btn-gold px-3 py-1.5 text-xs font-bold uppercase">Edit</Link>
                  <button onClick={() => del(a)} className="cw-btn-ghost px-3 py-1.5 text-xs font-bold uppercase text-live">Delete</button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}