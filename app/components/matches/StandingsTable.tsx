import React from "react";
import Avatar from "../ui/Avatar";

export default function StandingsTable({ rows, qualifiers = 0 }: { rows: any[]; qualifiers?: number }) {
  const th = "px-2 py-2.5 text-right";
  return (
    <div className="cw-panel overflow-x-auto">
      <table className="w-full min-w-[520px] text-sm">
        <thead>
          <tr className="border-b border-current/10 text-[11px] uppercase tracking-wider text-muted">
            <th className="px-3 py-2.5 text-left">#</th>
            <th className="px-3 py-2.5 text-left">Player / Team</th>
            <th className={th}>P</th><th className={th}>W</th><th className={th}>D</th><th className={th}>L</th>
            <th className={th}>GF</th><th className={th}>GA</th><th className={th}>GD</th>
            <th className={`${th} pr-4 text-gold`}>Pts</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => {
            const q = qualifiers > 0 && r.rank <= qualifiers;
            const gd = Number(r.goal_difference);
            return (
              <tr key={r.entry_id} className={`border-b border-current/5 ${q ? "bg-gold/5" : ""}`}>
                <td className={`px-3 py-2.5 font-display text-lg font-bold ${q ? "text-gold shadow-[inset_3px_0_0_var(--gold)]" : "text-muted"}`}>{r.rank}</td>
                <td className="px-3 py-2.5">
                  <span className="flex items-center gap-2.5">
                    <Avatar path={r.avatar_path} name={r.name} size={28} />
                    <span className="truncate font-medium">{r.name}</span>
                  </span>
                </td>
                <td className="px-2 py-2.5 text-right">{r.played}</td>
                <td className="px-2 py-2.5 text-right">{r.wins}</td>
                <td className="px-2 py-2.5 text-right">{r.draws}</td>
                <td className="px-2 py-2.5 text-right">{r.losses}</td>
                <td className="px-2 py-2.5 text-right">{r.goals_for}</td>
                <td className="px-2 py-2.5 text-right">{r.goals_against}</td>
                <td className="px-2 py-2.5 text-right">{gd > 0 ? `+${gd}` : gd}</td>
                <td className="px-2 py-2.5 pr-4 text-right font-display text-lg font-bold text-gold">{r.points}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}