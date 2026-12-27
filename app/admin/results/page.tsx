"use client";

import React, { useState } from "react";
import { useAuth } from "../../providers";
import { SectionTitle } from "../../components/ui/Section";
import PendingTab from "../../components/admin/results/PendingTab";
import AutoWinTab from "../../components/admin/results/AutoWinTab";
import MatchesTab from "../../components/admin/results/MatchesTab";

const TABS = [
  { id: "pending", label: "Pending results" },
  { id: "autowin", label: "Auto Win requests" },
  { id: "matches", label: "Matches & ties" },
];

export default function AdminResults() {
  const { can, loading } = useAuth();
  const [tab, setTab] = useState("pending");

  if (loading) return null;
  if (!can("results")) return <p className="text-sm text-muted">You do not have the Results permission.</p>;

  return (
    <div className="space-y-5">
      <SectionTitle title="Results" />
      <div className="flex flex-wrap gap-2">
        {TABS.map((x) => (
          <button key={x.id} onClick={() => setTab(x.id)}
            className={`px-4 py-2 text-xs font-bold uppercase tracking-wider ${tab === x.id ? "cw-btn-gold" : "cw-btn-ghost"}`}>
            {x.label}
          </button>
        ))}
      </div>
      {tab === "pending" && <PendingTab />}
      {tab === "autowin" && <AutoWinTab />}
      {tab === "matches" && <MatchesTab />}
    </div>
  );
}