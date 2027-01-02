import React from "react";
import Link from "next/link";
import { supabasePublic } from "../lib/cw/public";
import { fmtDate, storageUrl } from "../lib/cw/format";
import { EmptyState, SectionTitle } from "../components/ui/Section";
import ViewBadge from "../components/news/ViewBadge";

export const metadata = { title: "News" };
export const revalidate = 60;

export default async function NewsPage({ searchParams }: { searchParams: Promise<{ page?: string; cat?: string }> }) {
  const sp = await searchParams;
  const page = Math.max(1, Number(sp.page) || 1);
  const cat = /^[a-z0-9-]+$/.test(sp.cat ?? "") ? sp.cat : undefined;
  const sb = supabasePublic();
  const { data: pp } = await sb.from("site_settings").select("value").eq("key", "news_per_page").maybeSingle();
  const PER_PAGE = Math.min(48, Math.max(4, Number(pp?.value) || 12));

  const cols = "id,slug,title,summary,cover_path,published_at,byline," + (cat ? "news_categories!inner(slug,name)" : "news_categories(slug,name)");
  let q = sb.from("news_articles").select(cols, { count: "exact" })
    .in("status", ["published", "scheduled"])
    .order("published_at", { ascending: false, nullsFirst: false })
    .range((page - 1) * PER_PAGE, page * PER_PAGE - 1);
  if (cat) q = q.eq("news_categories.slug", cat);

  const [{ data, count }, cats] = await Promise.all([q, sb.from("news_categories").select("slug,name").order("name")]);
  const items = (data ?? []) as any[];
  const { data: vs } = items.length
    ? await sb.from("news_article_stats").select("article_id,views").in("article_id", items.map((a) => a.id))
    : { data: [] as any[] };
  const views = new Map<string, number>((vs ?? []).map((v: any) => [v.article_id, Number(v.views)]));
  const pages = Math.max(1, Math.ceil((count ?? 0) / PER_PAGE));
  const href = (p: number, c?: string) => {
    const u = new URLSearchParams();
    if (c) u.set("cat", c);
    if (p > 1) u.set("page", String(p));
    const qs = u.toString();
    return `/news${qs ? `?${qs}` : ""}`;
  };
  const chip = (on: boolean) => `px-3 py-1.5 text-xs font-bold uppercase tracking-wider ${on ? "cw-btn-gold" : "cw-btn-ghost"}`;

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <SectionTitle title="HQ News" />
      <div className="mb-6 flex flex-wrap gap-2">
        <Link href="/news" className={chip(!cat)}>All</Link>
        {(cats.data ?? []).map((c: any) => (
          <Link key={c.slug} href={href(1, c.slug)} className={chip(cat === c.slug)}>{c.name}</Link>
        ))}
      </div>

      {items.length === 0 ? (
        <EmptyState text="No news yet." />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((a) => {
            const cover = storageUrl("news", a.cover_path);
            const c = Array.isArray(a.news_categories) ? a.news_categories[0] : a.news_categories;
            return (
              <Link key={a.slug} href={`/news/${a.slug}`} className="cw-panel overflow-hidden transition hover:-translate-y-0.5">
                <div className="aspect-video bg-current/10">
                  {cover && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={cover} alt="" className="h-full w-full object-cover" loading="lazy" />
                  )}
                </div>
                <div className="space-y-2 p-4">
                  <p className="text-[11px] font-bold uppercase tracking-widest text-gold">
                    {[c?.name, a.byline ? `By ${a.byline}` : null, a.published_at ? fmtDate(a.published_at) : null].filter(Boolean).join(" · ")}
                  </p>
                  <ViewBadge n={views.get(a.id) ?? 0} />
                  <h3 className="font-display text-2xl font-bold uppercase leading-tight">{a.title}</h3>
                  {a.summary && <p className="line-clamp-3 text-sm text-muted">{a.summary}</p>}
                </div>
              </Link>
            );
          })}
        </div>
      )}

      {pages > 1 && (
        <div className="mt-8 flex items-center justify-center gap-4 text-sm">
          {page > 1 && <Link href={href(page - 1, cat)} className="cw-btn-ghost px-4 py-2 text-xs font-bold uppercase">← Newer</Link>}
          <span className="text-muted">Page {page} of {pages}</span>
          {page < pages && <Link href={href(page + 1, cat)} className="cw-btn-ghost px-4 py-2 text-xs font-bold uppercase">Older →</Link>}
        </div>
      )}
    </div>
  );
}