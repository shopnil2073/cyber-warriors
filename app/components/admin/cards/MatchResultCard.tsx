"use client";

import React, { useRef, useState } from "react";
import { supabaseBrowser } from "../../../lib/cw/browser";
import { fmtDate, storageUrl } from "../../../lib/cw/format";
import { type Adjust, NO_ADJUST, type Theme, toDataUrl } from "../../../lib/cw/cards";
import { AdjustControls, ExportButton, ImageInput, Section, Stage, StudioLayout, TextField, ThemeToggle } from "./kit";
import { MatchPicker } from "./pickers";
import { MatchResultArt } from "./designs";

const W = 1080, H = 1080;

export default function MatchResultCard() {
  const nodeRef = useRef<HTMLDivElement>(null);
  const [theme, setTheme] = useState<Theme>("dark");
  const [f, setF] = useState({ title: "TOURNAMENT NAME", stage: "ROUND", nameA: "PLAYER A", nameB: "PLAYER B", a: "0", b: "0", note: "", date: "", motm: "" });
  const [imgA, setImgA] = useState<string | null>(null);
  const [imgB, setImgB] = useState<string | null>(null);
  const [adjA, setAdjA] = useState<Adjust>(NO_ADJUST);
  const [adjB, setAdjB] = useState<Adjust>(NO_ADJUST);
  const set = (k: keyof typeof f) => (v: string) => setF((x) => ({ ...x, [k]: v }));

  async function avatar(path?: string | null) {
    const url = storageUrl("avatars", path);
    if (!url) return null;
    try { return await toDataUrl(url); } catch { return url; }
  }

  async function pick(m: any) {
    const ga = (m.reg_a ?? 0) + (m.et_a ?? 0), gb = (m.reg_b ?? 0) + (m.et_b ?? 0);
    const note = m.result_type === "auto_win" ? "Auto Win" : m.result_type === "forfeit" ? "Forfeit"
      : m.pen_a != null ? `${m.pen_a}–${m.pen_b} on penalties` : m.et_a != null ? "After extra time" : "";
    const leg = m.stage === "knockout" ? (m.leg >= 3 ? "Deciding match" : m.leg > 1 ? `Leg ${m.leg}` : "") : m.leg === 2 ? "Leg 2" : "";
    let motm = "";
    if (m.confirmed_motm_player_id) {
      const { data } = await supabaseBrowser().from("profiles").select("display_name").eq("id", m.confirmed_motm_player_id).maybeSingle();
      motm = data?.display_name ?? "";
    }
    setF({
      title: m.tournament_name, stage: [m.stage_label, leg].filter(Boolean).join(" · "),
      nameA: m.name_a ?? "", nameB: m.name_b ?? "", a: String(ga), b: String(gb), note,
      date: m.scheduled_at ? fmtDate(m.scheduled_at) : "", motm,
    });
    setAdjA(NO_ADJUST); setAdjB(NO_ADJUST);
    setImgA(await avatar(m.avatar_a));
    setImgB(await avatar(m.avatar_b));
  }

  return (
    <StudioLayout
      controls={
        <>
          <Section title="1. Pick a completed match"><MatchPicker onPick={pick} /></Section>
          <Section title="2. Edit text">
            <TextField label="Tournament" value={f.title} onChange={set("title")} />
            <TextField label="Stage" value={f.stage} onChange={set("stage")} />
            <TextField label="Player / team A" value={f.nameA} onChange={set("nameA")} />
            <TextField label="Player / team B" value={f.nameB} onChange={set("nameB")} />
            <div className="grid grid-cols-2 gap-3">
              <TextField label="Score A" value={f.a} onChange={set("a")} max={3} />
              <TextField label="Score B" value={f.b} onChange={set("b")} max={3} />
            </div>
            <TextField label="Note (e.g. After extra time)" value={f.note} onChange={set("note")} />
            <TextField label="Date" value={f.date} onChange={set("date")} />
            <TextField label="Man of the Match (optional)" value={f.motm} onChange={set("motm")} />
          </Section>
          <Section title="3. Photos">
            <ImageInput label="Replace photo A" onData={setImgA} />
            <details><summary className="cursor-pointer text-xs font-bold uppercase text-gold">Adjust photo A</summary><div className="pt-2"><AdjustControls value={adjA} onChange={setAdjA} /></div></details>
            <ImageInput label="Replace photo B" onData={setImgB} />
            <details><summary className="cursor-pointer text-xs font-bold uppercase text-gold">Adjust photo B</summary><div className="pt-2"><AdjustControls value={adjB} onChange={setAdjB} /></div></details>
          </Section>
          <Section title="4. Style & export">
            <ThemeToggle value={theme} onChange={setTheme} />
            <ExportButton nodeRef={nodeRef} w={W} h={H} name={`result-${f.nameA}-vs-${f.nameB}`} />
          </Section>
        </>
      }
      preview={
        <Stage w={W} h={H} nodeRef={nodeRef}>
          <MatchResultArt theme={theme} f={f} imgA={imgA} imgB={imgB} adjA={adjA} adjB={adjB} />
        </Stage>
      }
    />
  );
}