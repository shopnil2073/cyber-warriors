import React from "react";
import Link from "next/link";
import Avatar from "../ui/Avatar";
import { Badge } from "../ui/Section";
import { fmtDate, fmtTime } from "../../lib/cw/format";

function Side({ name, avatar, win, right }: { name?: string | null; avatar?: string | null; win?: boolean; right?: boolean }) {
  return (
    <div className={`flex min-w-0 items-center gap-2 ${right ? "flex-row-reverse text-right" : ""}`}>
      <Avatar path={avatar} name={name} size={36} ring={win} />
      <span className={`truncate text-sm ${win ? "font-bold text-gold" : "font-medium"}`}>{name ?? "TBD"}</span>
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  if (status === "live") return <Badge tone="live" pulse>Live</Badge>;
  if (status === "completed") return <Badge tone="win">Completed</Badge>;
  if (status === "cancelled") return <Badge>Cancelled</Badge>;
  return <Badge>Upcoming</Badge>;
}

export default function MatchCard({ m, showTournament = true }: { m: any; showTournament?: boolean }) {
  const done = m.result_id != null;
  const a = (m.reg_a ?? 0) + (m.et_a ?? 0);
  const b = (m.reg_b ?? 0) + (m.et_b ?? 0);
  const note =
    m.result_type === "auto_win" ? "Auto Win"
    : m.result_type === "forfeit" ? "Forfeit"
    : m.pen_a != null ? `${m.pen_a}–${m.pen_b} pens`
    : m.et_a != null ? "a.e.t."
    : null;
  const legLabel =
    m.stage === "knockout" ? (m.leg >= 3 ? "Deciding match" : `Leg ${m.leg}`) : m.leg === 2 ? "Leg 2" : null;
  const head = [showTournament ? m.tournament_name : null, m.stage_label, legLabel].filter(Boolean).join(" · ");

  return (
    <Link href={`/event/${m.tournament_slug}`} className="cw-panel block p-4 transition hover:-translate-y-0.5">
      <div className="mb-3 flex items-center justify-between gap-2 text-[11px] font-bold uppercase tracking-wider text-muted">
        <span className="truncate">{head || "\u00A0"}</span>
        <StatusBadge status={m.status} />
      </div>
      <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3">
        <Side name={m.name_a} avatar={m.avatar_a} win={done && m.match_outcome === "a_win"} />
        <div className="min-w-16 text-center">
          {done ? (
            <>
              <p className="font-display text-3xl font-bold">{a} – {b}</p>
              {note && <p className="text-[10px] uppercase tracking-wider text-muted">{note}</p>}
            </>
          ) : (
            <>
              <p className="font-display text-xl font-bold text-gold">{m.scheduled_at ? fmtTime(m.scheduled_at) : "TBA"}</p>
              <p className="text-[10px] uppercase tracking-wider text-muted">{m.scheduled_at ? fmtDate(m.scheduled_at) : "Date TBA"}</p>
            </>
          )}
        </div>
        <Side name={m.name_b} avatar={m.avatar_b} win={done && m.match_outcome === "b_win"} right />
      </div>
    </Link>
  );
}