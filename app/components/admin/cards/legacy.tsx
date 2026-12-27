"use client";

import React, { useState } from "react";
import { supabaseBrowser } from "../../../lib/cw/browser";
import { formatLabel } from "../../../lib/cw/labels";
import { storageUrl } from "../../../lib/cw/format";
import { removeBackground } from "../../../lib/bgRemoval";
import { PlayerPicker, type PickedPlayer } from "./pickers";

export type FilledPlayer = PickedPlayer & { cutout: string | null };

const blobToData = (b: Blob) =>
  new Promise<string>((res, rej) => {
    const r = new FileReader();
    r.onloadend = () => res(String(r.result));
    r.onerror = rej;
    r.readAsDataURL(b);
  });

// AI background removal; falls back to the original photo if it fails
export async function cutoutFromBlob(blob: Blob): Promise<string> {
  try {
    return await blobToData(await removeBackground(blob, { model: "isnet_fp16", output: { format: "image/png", quality: 0.8 } }));
  } catch {
    return await blobToData(blob);
  }
}
export async function cutoutFromDataUrl(d: string) {
  return cutoutFromBlob(await (await fetch(d)).blob());
}
export async function cutoutFromUrl(url: string): Promise<string | null> {
  try {
    const r = await fetch(url, { mode: "cors" });
    return r.ok ? await cutoutFromBlob(await r.blob()) : null;
  } catch {
    return null;
  }
}

export function PlayerFill({ onFill }: { onFill: (p: FilledPlayer) => void }) {
  const [busy, setBusy] = useState(false);
  const [cut, setCut] = useState(true);
  return (
    <div className="space-y-2 rounded-xl border border-[#D4AF37]/40 bg-[#0B0E14] p-3.5">
      <span className="block text-[10px] font-bold uppercase text-[#D4AF37]">🔎 AUTO-FILL FROM THE PLAYER DATABASE</span>
      <PlayerPicker
        onPick={async (pl) => {
          setBusy(true);
          let cutout = pl.avatar;
          if (pl.avatar && cut) {
            try { cutout = await cutoutFromDataUrl(pl.avatar); } catch { /* keep original */ }
          }
          setBusy(false);
          onFill({ ...pl, cutout });
        }}
      />
      <label className="flex items-center gap-2 text-[10px] font-bold uppercase text-gray-400">
        <input type="checkbox" checked={cut} onChange={(e) => setCut(e.target.checked)} /> Remove photo background (AI)
      </label>
      {busy && <p className="animate-pulse text-[10px] font-bold text-amber-400">⏳ Preparing the photo...</p>}
    </div>
  );
}

/* ---------- data for MotmMatchCard (replaces the old lib/tournament queries) ---------- */
export type MatchCard = {
  id: string; tournament_name: string; category: string; stage: string;
  home_name: string; away_name: string; home_score: number; away_score: number;
  motm_name: string | null; motm_avatar: string | null;
};

export async function loadMotmMatches(): Promise<MatchCard[]> {
  const sb = supabaseBrowser();
  const { data } = await sb.from("fixtures_view").select("*").eq("status", "completed").not("result_id", "is", null)
    .order("scheduled_at", { ascending: false, nullsFirst: false }).limit(60);
  const rows = data ?? [];
  const ids = [...new Set(rows.map((r: any) => r.confirmed_motm_player_id).filter(Boolean))];
  const pf: Record<string, any> = {};
  if (ids.length) {
    const { data: p } = await sb.from("profiles").select("id,display_name,avatar_path").in("id", ids);
    (p ?? []).forEach((x: any) => (pf[x.id] = x));
  }
  return rows.map((r: any) => {
    const m = r.confirmed_motm_player_id ? pf[r.confirmed_motm_player_id] : null;
    return {
      id: r.match_id, tournament_name: r.tournament_name, category: formatLabel(r.format),
      stage: r.stage_label ?? `Round ${r.round_no}`,
      home_name: r.name_a ?? "", away_name: r.name_b ?? "",
      home_score: (r.reg_a ?? 0) + (r.et_a ?? 0), away_score: (r.reg_b ?? 0) + (r.et_b ?? 0),
      motm_name: m?.display_name ?? null, motm_avatar: storageUrl("avatars", m?.avatar_path),
    };
  });
}