import React from "react";

export default function StatGrid({ s }: { s: any }) {
  const gd = Number(s?.goal_difference ?? 0);
  const tiles: [string, string | number][] = [
    ["Rating", Math.round(Number(s?.rating ?? 0))],
    ["Rank", s?.rank_rating ? `#${s.rank_rating}` : "—"],
    ["Matches", s?.matches ?? 0],
    ["Win rate", `${Number(s?.win_rate ?? 0).toFixed(0)}%`],
    ["Wins", s?.wins ?? 0],
    ["Goals", s?.goals ?? 0],
    ["Goal diff", gd > 0 ? `+${gd}` : gd],
    ["MOTM", s?.motm ?? 0],
  ];
  return (
    <div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {tiles.map(([label, value]) => (
          <div key={label} className="cw-panel p-4 text-center">
            <p className="font-display text-3xl font-bold"><span className="cw-gold-text">{value}</span></p>
            <p className="mt-1 text-[11px] font-bold uppercase tracking-widest text-muted">{label}</p>
          </div>
        ))}
      </div>
      <p className="mt-2 text-center text-xs text-muted">
        {s?.wins ?? 0}W {s?.draws ?? 0}D {s?.losses ?? 0}L · Knockout ties won {s?.tie_wins ?? 0}
      </p>
    </div>
  );
}