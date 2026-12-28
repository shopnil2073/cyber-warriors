import React from "react";
import MatchCard from "./MatchCard";
import { EmptyState } from "../ui/Section";
import { dayKey, fmtDayLong } from "../../lib/cw/format";

export default function FixtureList({ matches, showTournament = true }: { matches: any[]; showTournament?: boolean }) {
  if (!matches.length) return <EmptyState text="No matches to show yet." />;

  const groups = new Map<string, any[]>();
  for (const m of matches) {
    const k = m.scheduled_at ? dayKey(m.scheduled_at) : "tba";
    if (!groups.has(k)) groups.set(k, []);
    groups.get(k)!.push(m);
  }
  const keys = [...groups.keys()].sort((x, y) => (x === "tba" ? 1 : y === "tba" ? -1 : 0));

  return (
    <div className="space-y-8">
      {keys.map((k) => {
        const list = groups.get(k)!;
        const md = list.find((m) => m.matchday)?.matchday;
        return (
          <section key={k}>
            <h3 className="mb-3 text-xs font-bold uppercase tracking-widest text-gold">
              {k === "tba" ? "Date to be announced" : fmtDayLong(k)}
              {md ? ` · Matchday ${md}` : ""}
            </h3>
            <div className="grid gap-3 md:grid-cols-2">
              {list.map((m) => (
                <MatchCard key={m.match_id} m={m} showTournament={showTournament} />
              ))}
            </div>
          </section>
        );
      })}
    </div>
  );
}