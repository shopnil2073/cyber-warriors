"use client";

import React, { useRef, useState } from "react";
import { STRUCTURE_LABEL, formatLabel } from "../../../lib/cw/labels";
import { fmtPlainDate } from "../../../lib/cw/format";
import { type Adjust, NO_ADJUST, type Theme } from "../../../lib/cw/cards";
import { AdjustControls, ExportButton, ImageInput, Section, Slider, Stage, StudioLayout, TextField, ThemeToggle } from "./kit";
import { TournamentPicker } from "./pickers";
import { PosterArt } from "./designs";

const W = 1080, H = 1350;

export default function PosterCard() {
  const nodeRef = useRef<HTMLDivElement>(null);
  const [theme, setTheme] = useState<Theme>("dark");
  const [f, setF] = useState({
    kicker: "SOLO TOURNAMENT", title: "TOURNAMENT NAME", format: "SINGLE ROUND ROBIN", date: "", prize: "",
    details: "Registration on cyber-warriors.xyz\nRequest to join from the Event page\nAdmin approval required", cta: "REGISTER NOW",
  });
  const [bg, setBg] = useState<string | null>(null);
  const [adj, setAdj] = useState<Adjust>(NO_ADJUST);
  const [overlay, setOverlay] = useState(65);
  const set = (k: keyof typeof f) => (v: string) => setF((x) => ({ ...x, [k]: v }));

  function pick(t: any) {
    setF((x) => ({
      ...x, kicker: `${formatLabel(t.format)} TOURNAMENT`.toUpperCase(), title: t.name.toUpperCase(),
      format: STRUCTURE_LABEL[t.structure].toUpperCase(),
      date: [fmtPlainDate(t.start_date), fmtPlainDate(t.end_date)].filter(Boolean).join(" – "),
      prize: t.prize_text ?? "", cta: t.status === "open" ? "REGISTER NOW" : "",
    }));
  }

  return (
    <StudioLayout
      controls={
        <>
          <Section title="1. Fill from a tournament (optional)"><TournamentPicker onPick={pick} /></Section>
          <Section title="2. Text">
            <TextField label="Top line" value={f.kicker} onChange={set("kicker")} />
            <TextField label="Title" value={f.title} onChange={set("title")} />
            <TextField label="Format line" value={f.format} onChange={set("format")} />
            <TextField label="Date" value={f.date} onChange={set("date")} />
            <TextField label="Prize" value={f.prize} onChange={set("prize")} />
            <TextField label="Details (one per line)" value={f.details} onChange={set("details")} multiline max={400} />
            <TextField label="Button text" value={f.cta} onChange={set("cta")} />
          </Section>
          <Section title="3. Background image">
            <ImageInput label="Upload image" onData={(d) => { setBg(d); setAdj(NO_ADJUST); }} />
            {bg && <><AdjustControls value={adj} onChange={setAdj} /><button onClick={() => setBg(null)} className="cw-btn-ghost px-3 py-1.5 text-[11px] font-bold uppercase">Remove image</button></>}
            <Slider label="Shade %" value={overlay} min={0} max={95} onChange={setOverlay} />
          </Section>
          <Section title="4. Style & export">
            <ThemeToggle value={theme} onChange={setTheme} />
            <ExportButton nodeRef={nodeRef} w={W} h={H} name={`poster-${f.title}`} />
          </Section>
        </>
      }
      preview={
        <Stage w={W} h={H} nodeRef={nodeRef}>
          <PosterArt theme={theme} f={f} bg={bg} adj={adj} overlay={overlay} />
        </Stage>
      }
    />
  );
}