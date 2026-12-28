"use client";

import React, { useRef, useState } from "react";
import { supabaseBrowser } from "../../../lib/cw/browser";
import { STRUCTURE_LABEL, formatLabel } from "../../../lib/cw/labels";
import type { Theme } from "../../../lib/cw/cards";
import { ExportButton, Section, Stage, StudioLayout, TextField, ThemeToggle } from "./kit";
import { TournamentPicker } from "./pickers";
import { BracketArt, type BRound } from "./designs";

const W = 1600, H = 900;

export default function BracketCard() {
  const nodeRef = useRef<HTMLDivElement>(null);
  const [theme, setTheme] = useState<Theme>("dark");
  const [title, setTitle] = useState("TOURNAMENT NAME");
  const [sub, setSub] = useState("KNOCKOUT STAGE");
  const [rounds, setRounds] = useState<BRound[]>([]);
  const [msg, setMsg] = useState("");

  async function pick(t: any) {
    setMsg("Loading bracket...");
    const sb = supabaseBrowser();
    const [ties, fx] = await Promise.all([
      sb.from("tie_view").select("*").eq("tournament_id", t.id).order("round_no").order("tie_no"),
      sb.from("fixtures_view").select("*").eq("tournament_id", t.id).not("tie_id", "is", null).order("leg"),
    ]);
    if (!ties.data?.length) { setRounds([]); return setMsg("This tournament has no knockout bracket yet."); }
    const byRound = new Map<number, BRound>();
    for (const x of ties.data as any[]) {
      const legs = (fx.data ?? []).filter((m: any) => m.tie_id === x.id && m.result_id != null).map((m: any) => {
        const ga = (m.reg_a ?? 0) + (m.et_a ?? 0), gb = (m.reg_b ?? 0) + (m.et_b ?? 0);
        return m.entry_a_id === x.entry_a_id ? [ga, gb] : [gb, ga];
      });
      const win = x.winner_entry_id ? (x.winner_entry_id === x.entry_a_id ? "A" : "B") : null;
      if (!byRound.has(x.round_no)) byRound.set(x.round_no, { label: x.stage_label ?? `Round ${x.round_no}`, ties: [] });
      byRound.get(x.round_no)!.ties.push({
        id: x.id, next: x.next_tie_id ?? null, a: x.name_a ?? "TBD", b: x.name_b ?? "TBD",
        sa: legs.map((l: number[]) => l[0]).join(" · "), sb: legs.map((l: number[]) => l[1]).join(" · "), win,
      });
    }
    setRounds([...byRound.entries()].sort((m, n) => m[0] - n[0]).map(([, r]) => r));
    setTitle(t.name);
    setSub(`${formatLabel(t.format)} · ${STRUCTURE_LABEL[t.structure]}`.toUpperCase());
    setMsg("");
  }

  return (
    <StudioLayout
      controls={
        <>
          <Section title="1. Pick a tournament">
            <TournamentPicker onPick={pick} only={["knockout", "groups_knockout"]} />
            {msg && <p className="text-xs text-muted">{msg}</p>}
          </Section>
          <Section title="2. Text & style">
            <TextField label="Title" value={title} onChange={setTitle} />
            <TextField label="Subtitle" value={sub} onChange={setSub} />
            <ThemeToggle value={theme} onChange={setTheme} />
            <ExportButton nodeRef={nodeRef} w={W} h={H} name={`bracket-${title}`} />
          </Section>
        </>
      }
      preview={
        <Stage w={W} h={H} nodeRef={nodeRef}>
          <BracketArt theme={theme} title={title} sub={sub} rounds={rounds} />
        </Stage>
      }
    />
  );
}