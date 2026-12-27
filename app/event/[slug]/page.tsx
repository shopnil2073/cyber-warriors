import React from "react";
import { notFound } from "next/navigation";
import { supabasePublic } from "../../lib/cw/public";
import {
  DECIDED_BY_LABEL, METHOD_LABEL, STRUCTURE_LABEL, TIE_STATUS_LABEL, TOURNAMENT_STATUS, formatLabel,
} from "../../lib/cw/labels";
import { fmtPlainDate, storageUrl } from "../../lib/cw/format";
import Avatar from "../../components/ui/Avatar";
import FixtureList from "../../components/matches/FixtureList";
import StandingsTable from "../../components/matches/StandingsTable";
import { Badge, EmptyState, SectionTitle } from "../../components/ui/Section";
import JoinPanel from "../../components/event/JoinPanel";

export const revalidate = 30;

function TieCard({ t, legs }: { t: any; legs: any[] }) {
  const winA = t.winner_entry_id && t.winner_entry_id === t.entry_a_id;
  const winB = t.winner_entry_id && t.winner_entry_id === t.entry_b_id;
  const rows = [...legs].sort((x, y) => x.leg - y.leg).map((l) => {
    let g: string = "—";
    if (l.result_id != null) {
      const ga = (l.reg_a ?? 0) + (l.et_a ?? 0);
      const gb = (l.reg_b ?? 0) + (l.et_b ?? 0);
      const same = l.entry_a_id === t.entry_a_id;
      g = same ? `${ga} – ${gb}` : `${gb} – ${ga}`;
      if (l.pen_a != null) {
        g += same ? ` (${l.pen_a}–${l.pen_b} p)` : ` (${l.pen_b}–${l.pen_a} p)`;
      }
    }
    return { key: l.match_id, label: l.leg >= 3 ? "Deciding" : `Leg ${l.leg}`, g };
  });

  return (
    <div className="cw-panel w-64 shrink-0 space-y-3 p-3">
      <div className="space-y-2">
        {[{ n: t.name_a, av: t.avatar_a, w: winA }, { n: t.name_b, av: t.avatar_b, w: winB }].map((s, k) => (
          <div key={k} className="flex items-center gap-2">
            <Avatar path={s.av} name={s.n} size={28} ring={!!s.w} />
            <span className={`truncate text-sm ${s.w ? "font-bold text-gold" : ""}`}>{s.n ?? "TBD"}</span>
          </div>
        ))}
      </div>
      {rows.length > 0 && (
        <div className="space-y-1 border-t border-current/10 pt-2 text-xs">
          {rows.map((r) => (
            <div key={r.key} className="flex justify-between text-muted">
              <span>{r.label}</span><span className="font-bold text-current">{r.g}</span>
            </div>
          ))}
          {t.goals_a != null && (
            <div className="flex justify-between text-muted">
              <span>Aggregate</span><span className="font-bold text-current">{t.goals_a} – {t.goals_b}</span>
            </div>
          )}
        </div>
      )}
      <p className="text-[11px] uppercase tracking-wider text-muted">
        {t.status === "completed"
          ? `Advanced: ${t.winner_name} · ${DECIDED_BY_LABEL[t.decided_by] ?? ""}`
          : TIE_STATUS_LABEL[t.status] ?? t.status}
      </p>
    </div>
  );
}

export default async function EventDetail({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const sb = supabasePublic();
  const { data: t } = await sb.from("tournaments").select("*").eq("slug", slug).maybeSingle();
  if (!t || t.status === "draft") notFound();

  const [entries, ties, fixtures, standings] = await Promise.all([
    sb.from("entry_display").select("*").eq("tournament_id", t.id).order("name"),
    sb.from("tie_view").select("*").eq("tournament_id", t.id).order("round_no").order("tie_no"),
    sb.from("fixtures_view").select("*").eq("tournament_id", t.id)
      .order("scheduled_at", { ascending: true, nullsFirst: false }).order("round_no").order("match_no").limit(300),
    sb.rpc("standings", { p_tournament: t.id }),
  ]);

  const tieList = (ties.data ?? []) as any[];
  const matches = (fixtures.data ?? []) as any[];
  const rounds = new Map<number, any[]>();
  for (const x of tieList) {
    if (!rounds.has(x.round_no)) rounds.set(x.round_no, []);
    rounds.get(x.round_no)!.push(x);
  }
  const s = TOURNAMENT_STATUS[t.status];
  const banner = storageUrl("tournaments", t.banner_path);
  const dates = [fmtPlainDate(t.start_date), fmtPlainDate(t.end_date)].filter(Boolean).join(" – ");

  return (
    <div className="mx-auto max-w-6xl space-y-10 px-4 py-8">
      <header className="cw-panel overflow-hidden">
        {banner && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={banner} alt="" className="aspect-[16/6] w-full object-cover" />
        )}
        <div className="space-y-3 p-5">
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="gold">{formatLabel(t.format)}</Badge>
            <Badge>{STRUCTURE_LABEL[t.structure]}</Badge>
            {s && <Badge tone={s.tone} pulse={t.status === "live"}>{s.label}</Badge>}
            {t.knockout_method && <Badge>{METHOD_LABEL[t.knockout_method]}</Badge>}
          </div>
          <h1 className="font-display text-4xl font-bold uppercase"><span className="cw-gold-text">{t.name}</span></h1>
          {dates && <p className="text-sm text-muted">{dates}</p>}
          {t.prize_text && <p className="text-sm font-bold text-gold">Prize: {t.prize_text}</p>}
          {t.description && <p className="whitespace-pre-line text-sm text-muted">{t.description}</p>}
        </div>
      </header>
      <JoinPanel t={{ id: t.id, slug: t.slug, status: t.status, format: t.format }} />

      {rounds.size > 0 && (
        <section>
          <SectionTitle title="Knockout" />
          <div className="flex gap-6 overflow-x-auto pb-3">
            {[...rounds.entries()].map(([r, list]) => (
              <div key={r} className="space-y-3">
                <h3 className="text-xs font-bold uppercase tracking-widest text-gold">{list[0].stage_label ?? `Round ${r}`}</h3>
                {list.map((x) => (
                  <TieCard key={x.id} t={x} legs={matches.filter((m) => m.tie_id === x.id)} />
                ))}
              </div>
            ))}
          </div>
        </section>
      )}

      {t.structure !== "knockout" && (standings.data ?? []).length > 0 && (
        <section className="space-y-5">
          <SectionTitle title={t.structure === "groups_knockout" ? "Group Tables" : "League Table"} />
          {[...new Set((standings.data as any[]).map((r) => r.group_name ?? ""))].map((g) => (
            <div key={g} className="space-y-2">
              {g && <h3 className="text-xs font-bold uppercase tracking-widest text-gold">Group {g}</h3>}
              <StandingsTable
                rows={(standings.data as any[]).filter((r) => (r.group_name ?? "") === g)}
                qualifiers={t.structure === "groups_knockout" ? t.qualifiers_per_group : 0}
              />
            </div>
          ))}
        </section>
      )}

      <section>
        <SectionTitle title="Fixtures & Results" />
        <FixtureList matches={matches} showTournament={false} />
      </section>

      <section>
        <SectionTitle title={`Participants (${(entries.data ?? []).length})`} />
        {(entries.data ?? []).length === 0 ? (
          <EmptyState text="No participants yet." />
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {(entries.data ?? []).map((e: any) => (
              <div key={e.entry_id} className="cw-panel flex items-center gap-2 p-3">
                <Avatar path={e.avatar_path} name={e.name} size={32} />
                <span className="truncate text-sm font-medium">{e.name}</span>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}