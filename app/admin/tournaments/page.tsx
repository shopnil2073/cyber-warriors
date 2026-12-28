"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { supabaseBrowser } from "../../lib/cw/browser";
import { useAuth } from "../../providers";
import { STRUCTURE_LABEL, formatLabel } from "../../lib/cw/labels";
import { fmtPlainDate } from "../../lib/cw/format";
import { Badge, EmptyState, SectionTitle } from "../../components/ui/Section";

const TONE: Record<string, "gold" | "live" | "win" | "muted"> = { draft: "muted", open: "gold", live: "live", completed: "win", archived: "muted" };

export default function AdminTournaments() {
  const { can, loading } = useAuth();
  const [list, setList] = useState<any[] | null>(null);

  useEffect(() => {
    supabaseBrowser().from("tournaments")
      .select("id,slug,name,format,structure,status,start_date,tournament_entries(count)")
      .order("created_at", { ascending: false })
      .then(({ data }) => setList(data ?? []));
  }, []);

  if (loading) return null;
  if (!can("tournaments")) return <p className="text-sm text-muted">You do not have the Tournaments permission.</p>;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <SectionTitle title="Tournaments" />
        <Link href="/admin/tournaments/new" className="cw-btn-gold mb-4 px-4 py-2 text-xs font-bold uppercase tracking-wider">+ New</Link>
      </div>
      {!list ? (
        <p className="text-sm text-muted">Loading...</p>
      ) : list.length === 0 ? (
        <EmptyState text="No tournaments yet. Create the first one." />
      ) : (
        <div className="space-y-3">
          {list.map((t) => (
            <div key={t.id} className="cw-panel flex flex-wrap items-center justify-between gap-3 p-4">
              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge tone="gold">{formatLabel(t.format)}</Badge>
                  <Badge tone={TONE[t.status]}>{t.status}</Badge>
                </div>
                <p className="truncate font-display text-xl font-bold uppercase">{t.name}</p>
                <p className="text-xs text-muted">
                  {STRUCTURE_LABEL[t.structure]} · {t.tournament_entries?.[0]?.count ?? 0} entries
                  {t.start_date ? ` · ${fmtPlainDate(t.start_date)}` : ""}
                </p>
              </div>
              <div className="flex gap-2">
                {t.status !== "draft" && (
                  <Link href={`/event/${t.slug}`} className="cw-btn-ghost px-3 py-1.5 text-xs font-bold uppercase">View</Link>
                )}
                <Link href={`/admin/tournaments/${t.id}`} className="cw-btn-gold px-3 py-1.5 text-xs font-bold uppercase">Manage</Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}