import React from "react";
import Link from "next/link";
import { supabasePublic } from "../lib/cw/public";
import { FORMATS, STRUCTURE_LABEL, TOURNAMENT_STATUS, formatLabel } from "../lib/cw/labels";
import { fmtPlainDate, storageUrl } from "../lib/cw/format";
import { Badge, EmptyState, SectionTitle } from "../components/ui/Section";

export const metadata = { title: "Events · Cyber Warriors Club" };

const STATUSES = ["open", "live", "completed"];

function href(f?: string, s?: string) {
  const p = new URLSearchParams();
  if (f) p.set("format", f);
  if (s) p.set("status", s);
  const qs = p.toString();
  return `/event${qs ? `?${qs}` : ""}`;
}

function Chip({ to, active, children }: { to: string; active: boolean; children: React.ReactNode }) {
  return (
    <Link href={to} className={`px-3 py-1.5 text-xs font-bold uppercase tracking-wider ${active ? "cw-btn-gold" : "cw-btn-ghost"}`}>
      {children}
    </Link>
  );
}

export default async function EventPage({ searchParams }: { searchParams: Promise<{ format?: string; status?: string }> }) {
  const sp = await searchParams;
  const fmt = FORMATS.some((f) => f.id === sp.format) ? sp.format : undefined;
  const st = STATUSES.includes(sp.status ?? "") ? sp.status : undefined;

  const sb = supabasePublic();
  let q = sb.from("tournaments")
    .select("id,slug,name,format,structure,status,start_date,end_date,prize_text,banner_path,tournament_entries(count)")
    .neq("status", "archived")
    .order("start_date", { ascending: false, nullsFirst: false })
    .order("created_at", { ascending: false });
  if (fmt) q = q.eq("format", fmt);
  if (st) q = q.eq("status", st);
  const { data } = await q;
  const list = (data ?? []) as any[];

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <SectionTitle title="Events" />
      <div className="mb-3 flex flex-wrap gap-2">
        <Chip to={href(undefined, st)} active={!fmt}>All formats</Chip>
        {FORMATS.map((f) => <Chip key={f.id} to={href(f.id, st)} active={fmt === f.id}>{f.label}</Chip>)}
      </div>
      <div className="mb-6 flex flex-wrap gap-2">
        <Chip to={href(fmt)} active={!st}>All status</Chip>
        {STATUSES.map((s) => <Chip key={s} to={href(fmt, s)} active={st === s}>{TOURNAMENT_STATUS[s].label}</Chip>)}
      </div>

      {list.length === 0 ? (
        <EmptyState text="No events found." />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {list.map((t) => {
            const banner = storageUrl("tournaments", t.banner_path);
            const s = TOURNAMENT_STATUS[t.status];
            const entries = t.tournament_entries?.[0]?.count ?? 0;
            const dates = [fmtPlainDate(t.start_date), fmtPlainDate(t.end_date)].filter(Boolean).join(" – ");
            return (
              <Link key={t.id} href={`/event/${t.slug}`} className="cw-panel overflow-hidden transition hover:-translate-y-0.5">
                <div className="aspect-[16/7] bg-gradient-to-br from-[#d4af37]/25 to-transparent">
                  {banner && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={banner} alt="" className="h-full w-full object-cover" loading="lazy" />
                  )}
                </div>
                <div className="space-y-2 p-4">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge tone="gold">{formatLabel(t.format)}</Badge>
                    {s && <Badge tone={s.tone} pulse={t.status === "live"}>{s.label}</Badge>}
                  </div>
                  <h3 className="font-display text-2xl font-bold uppercase leading-tight">{t.name}</h3>
                  <p className="text-xs text-muted">{STRUCTURE_LABEL[t.structure]} · {entries} entries</p>
                  {dates && <p className="text-xs text-muted">{dates}</p>}
                  {t.prize_text && <p className="text-xs font-bold text-gold">{t.prize_text}</p>}
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}