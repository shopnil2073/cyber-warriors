"use client";

import React, { useRef, useState } from "react";
import { type Adjust, NO_ADJUST, type Theme } from "../../../lib/cw/cards";
import { AdjustControls, ExportButton, ImageInput, Section, Stage, StudioLayout, TextField, ThemeToggle } from "./kit";
import { PlayerPicker, TournamentPicker } from "./pickers";
import { AchievementArt } from "./designs";
import { inputCls } from "../../ui/auth-ui";

const W = 1080, H = 1080;
const TYPES = ["CHAMPION", "RUNNER-UP", "THIRD PLACE", "TOP SCORER", "BEST PLAYER", "MOST WINS", "UNBEATEN", "CUSTOM"];

export default function AchievementCard() {
  const nodeRef = useRef<HTMLDivElement>(null);
  const [theme, setTheme] = useState<Theme>("dark");
  const [f, setF] = useState({ headline: "CHAMPION", name: "PLAYER NAME", tournament: "TOURNAMENT NAME", date: "", stat: "" });
  const [photo, setPhoto] = useState<string | null>(null);
  const [adj, setAdj] = useState<Adjust>(NO_ADJUST);
  const set = (k: keyof typeof f) => (v: string) => setF((x) => ({ ...x, [k]: v }));

  return (
    <StudioLayout
      controls={
        <>
          <Section title="1. Player">
            <PlayerPicker onPick={(pl) => {
              setF((x) => ({ ...x, name: pl.name.toUpperCase(), stat: pl.stats ? `${pl.stats.wins} wins · ${pl.stats.goals} goals · ${Math.round(Number(pl.stats.rating))} rating` : x.stat }));
              setPhoto(pl.avatar); setAdj(NO_ADJUST);
            }} />
            <ImageInput label="Or upload a photo" onData={(d) => { setPhoto(d); setAdj(NO_ADJUST); }} />
            {photo && <AdjustControls value={adj} onChange={setAdj} />}
          </Section>
          <Section title="2. Achievement">
            <select value={TYPES.includes(f.headline) ? f.headline : "CUSTOM"} onChange={(e) => set("headline")(e.target.value === "CUSTOM" ? "YOUR TEXT" : e.target.value)} className={inputCls}>
              {TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
            </select>
            <TextField label="Headline" value={f.headline} onChange={set("headline")} max={30} />
            <TextField label="Player name" value={f.name} onChange={set("name")} />
            <div><p className="mb-1 text-[11px] font-bold uppercase tracking-wider text-muted">Tournament (optional picker)</p><TournamentPicker onPick={(t) => setF((x) => ({ ...x, tournament: t.name.toUpperCase() }))} /></div>
            <TextField label="Tournament text" value={f.tournament} onChange={set("tournament")} />
            <TextField label="Date / season" value={f.date} onChange={set("date")} />
            <TextField label="Stat line (optional)" value={f.stat} onChange={set("stat")} />
          </Section>
          <Section title="3. Style & export">
            <ThemeToggle value={theme} onChange={setTheme} />
            <ExportButton nodeRef={nodeRef} w={W} h={H} name={`${f.headline}-${f.name}`} />
          </Section>
        </>
      }
      preview={
        <Stage w={W} h={H} nodeRef={nodeRef}>
          <AchievementArt theme={theme} f={f} photo={photo} adj={adj} />
        </Stage>
      }
    />
  );
}