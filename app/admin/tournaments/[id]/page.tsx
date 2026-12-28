"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { supabaseBrowser } from "../../../lib/cw/browser";
import { useAuth } from "../../../providers";
import { STRUCTURE_LABEL, formatLabel } from "../../../lib/cw/labels";
import { Badge } from "../../../components/ui/Section";
import SettingsTab from "../../../components/admin/tournament/SettingsTab";
import EntriesTab from "../../../components/admin/tournament/EntriesTab";
import RequestsTab from "../../../components/admin/tournament/RequestsTab";
import GroupsTab from "../../../components/admin/tournament/GroupsTab";
import FixturesTab from "../../../components/admin/tournament/FixturesTab";
import StandingsTab from "../../../components/admin/tournament/StandingsTab";

export default function ManageTournament() {
  const { id } = useParams<{ id: string }>();
  const { can, loading } = useAuth();
  const [t, setT] = useState<any>(null); // null = loading, false = not found
  const [tab, setTab] = useState("settings");

  const load = useCallback(async () => {
    const { data } = await supabaseBrowser().from("tournaments").select("*").eq("id", id).maybeSingle();
    setT(data ?? false);
  }, [id]);
  useEffect(() => { load(); }, [load]);

  if (loading || t === null) return <p className="text-sm text-muted">Loading...</p>;
  if (!can("tournaments")) return <p className="text-sm text-muted">You do not have the Tournaments permission.</p>;
  if (t === false) return <p className="text-sm text-muted">Tournament not found. <Link href="/admin/tournaments" className="text-gold underline">Back</Link></p>;

  const tabs = [
    { id: "settings", label: "Settings" },
    { id: "entries", label: "Entries & Teams" },
    { id: "requests", label: "Join requests" },
    ...(t.structure === "groups_knockout" ? [{ id: "groups", label: "Groups" }] : []),
    { id: "fixtures", label: "Fixtures" },
    ...(t.structure !== "knockout" ? [{ id: "standings", label: "Standings" }] : []),
  ];

  return (
    <div className="space-y-5">
      <Link href="/admin/tournaments" className="text-xs font-bold uppercase tracking-widest text-gold">← Tournaments</Link>
      <header className="space-y-2">
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone="gold">{formatLabel(t.format)}</Badge>
          <Badge>{STRUCTURE_LABEL[t.structure]}</Badge>
          <Badge tone={t.status === "live" ? "live" : t.status === "open" ? "gold" : "muted"}>{t.status}</Badge>
        </div>
        <h1 className="font-display text-3xl font-bold uppercase"><span className="cw-gold-text">{t.name}</span></h1>
      </header>
      <div className="flex flex-wrap gap-2">
        {tabs.map((x) => (
          <button key={x.id} onClick={() => setTab(x.id)}
            className={`px-4 py-2 text-xs font-bold uppercase tracking-wider ${tab === x.id ? "cw-btn-gold" : "cw-btn-ghost"}`}>
            {x.label}
          </button>
        ))}
      </div>
      {tab === "settings" && <SettingsTab t={t} reload={load} />}
      {tab === "entries" && <EntriesTab t={t} />}
      {tab === "requests" && <RequestsTab t={t} />}
      {tab === "groups" && <GroupsTab t={t} />}
      {tab === "fixtures" && <FixturesTab t={t} />}
      {tab === "standings" && <StandingsTab t={t} />}
    </div>
  );
}