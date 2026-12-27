"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { supabaseBrowser } from "../lib/cw/browser";
import { useAuth } from "../providers";
import { dayKey } from "../lib/cw/format";
import { SectionTitle } from "../components/ui/Section";

export default function AdminDashboard() {
  const { can, profile } = useAuth();
  const [c, setC] = useState<Record<string, number> | null>(null);

  useEffect(() => {
    const sb = supabaseBrowser();
    const cnt = async (table: string, f?: (q: any) => any) => {
      let q: any = sb.from(table).select("id", { count: "exact", head: true });
      if (f) q = f(q);
      const { count } = await q;
      return count ?? 0;
    };
    const start = new Date(`${dayKey(new Date().toISOString())}T00:00:00+06:00`);
    const end = new Date(start.getTime() + 86400000);
    (async () => {
      const [players, live, open, today, subs, aw, drafts] = await Promise.all([
        cnt("profiles"),
        cnt("tournaments", (q) => q.eq("status", "live")),
        cnt("tournaments", (q) => q.eq("status", "open")),
        cnt("matches", (q) => q.gte("scheduled_at", start.toISOString()).lt("scheduled_at", end.toISOString()).neq("status", "cancelled")),
        cnt("result_submissions", (q) => q.eq("status", "pending")),
        cnt("auto_win_requests", (q) => q.eq("status", "pending")),
        cnt("news_articles", (q) => q.eq("status", "draft")),
      ]);
      setC({ players, live, open, today, subs, aw, drafts });
    })();
  }, []);

  const tiles: [string, string, string?][] = c
    ? [
        ["Players", String(c.players)],
        ["Live tournaments", String(c.live), "/admin/tournaments"],
        ["Open for registration", String(c.open), "/admin/tournaments"],
        ["Matches today", String(c.today)],
        ["Results awaiting approval", String(c.subs), "/admin/results"],
        ["Auto Win requests", String(c.aw), "/admin/results"],
        ["News drafts", String(c.drafts)],
      ]
    : [];

  return (
    <div className="space-y-6">
      <SectionTitle title="Dashboard" />
      <p className="text-sm text-muted">Welcome, {profile?.display_name ?? "admin"}.</p>
      {!c ? (
        <p className="text-sm text-muted">Loading...</p>
      ) : (
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {tiles.map(([label, value, href]) => {
            const inner = (
              <div className="cw-panel p-4 text-center">
                <p className="font-display text-4xl font-bold"><span className="cw-gold-text">{value}</span></p>
                <p className="mt-1 text-[11px] font-bold uppercase tracking-widest text-muted">{label}</p>
              </div>
            );
            return href ? <Link key={label} href={href}>{inner}</Link> : <div key={label}>{inner}</div>;
          })}
        </div>
      )}
      {can("tournaments") && (
        <Link href="/admin/tournaments/new" className="cw-btn-gold inline-block px-5 py-2.5 text-xs font-bold uppercase tracking-wider">
          + New tournament
        </Link>
      )}
    </div>
  );
}