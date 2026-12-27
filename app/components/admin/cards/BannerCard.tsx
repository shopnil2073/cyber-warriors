"use client";

import React, { useRef, useState } from "react";
import { STRUCTURE_LABEL, formatLabel } from "../../../lib/cw/labels";
import { fmtPlainDate } from "../../../lib/cw/format";
import { type Adjust, NO_ADJUST, type Theme } from "../../../lib/cw/cards";
import { AdjustControls, ExportButton, ImageInput, Section, Slider, Stage, StudioLayout, TextField, ThemeToggle } from "./kit";
import { TournamentPicker } from "./pickers";
import { BannerArt } from "./designs";

const W = 1600, H = 600;

export default function BannerCard() {
  const nodeRef = useRef<HTMLDivElement>(null);
  const [theme, setTheme] = useState<Theme>("dark");
  const [f, setF] = useState({ kicker: "CYBER WARRIORS CLUB", title: "TOURNAMENT NAME", sub: "SOLO · KNOCKOUT", date: "", prize: "", cta: "REGISTRATION OPEN" });
  const [bg, setBg] = useState<string | null>(null);
  const [adj, setAdj] = useState<Adjust>(NO_ADJUST);
  const [overlay, setOverlay] = useState(70);
  const set = (k: keyof typeof f) => (v: string) => setF((x) => ({ ...x, [k]: v }));

  function pick(t: any) {
    setF({
      kicker: "CYBER WARRIORS CLUB", title: t.name.toUpperCase(),
      sub: `${formatLabel(t.format)} · ${STRUCTURE_LABEL[t.structure]}`.toUpperCase(),
      date: [fmtPlainDate(t.start_date), fmtPlainDate(t.end_date)].filter(Boolean).join(" – "),
      prize: t.prize_text ?? "", cta: t.status === "open" ? "REGISTRATION OPEN" : "",
    });
  }

  return (
    <StudioLayout
      controls={
        <>
          <Section title="1. Fill from a tournament (optional)"><TournamentPicker onPick={pick} /></Section>
          <Section title="2. Text">
            <TextField label="Top line" value={f.kicker} onChange={set("kicker")} />
            <TextField label="Title" value={f.title} onChange={set("title")} />
            <TextField label="Subtitle" value={f.sub} onChange={set("sub")} />
            <TextField label="Date" value={f.date} onChange={set("date")} />
            <TextField label="Prize" value={f.prize} onChange={set("prize")} />
            <TextField label="Button text" value={f.cta} onChange={set("cta")} />
          </Section>
          <Section title="3. Background image">
            <ImageInput label="Upload image" onData={(d) => { setBg(d); setAdj(NO_ADJUST); }} />
            {bg && <><AdjustControls value={adj} onChange={setAdj} /><button onClick={() => setBg(null)} className="cw-btn-ghost px-3 py-1.5 text-[11px] font-bold uppercase">Remove image</button></>}
            <Slider label="Text shade %" value={overlay} min={0} max={95} onChange={setOverlay} />
          </Section>
          <Section title="4. Style & export">
            <ThemeToggle value={theme} onChange={setTheme} />
            <ExportButton nodeRef={nodeRef} w={W} h={H} name={`banner-${f.title}`} />
          </Section>
        </>
      }
      preview={
        <Stage w={W} h={H} nodeRef={nodeRef}>
          <BannerArt theme={theme} f={f} bg={bg} adj={adj} overlay={overlay} />
        </Stage>
      }
    />
  );
}