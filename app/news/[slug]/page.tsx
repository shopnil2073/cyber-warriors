import React from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import sanitizeHtml from "sanitize-html";
import { supabasePublic } from "../../lib/cw/public";
import { fmtDate, storageUrl } from "../../lib/cw/format";
import { Badge } from "../../components/ui/Section";
import ViewCount from "../../components/news/ViewCount";

export const revalidate = 60;

async function getArticle(slug: string) {
  const sb = supabasePublic();
  const { data } = await sb.from("news_articles")
    .select("id,slug,title,summary,cover_path,cover_alt,body_html,byline,published_at,news_categories(slug,name),news_article_tags(news_tags(slug,name))")
    .eq("slug", slug).in("status", ["published", "scheduled"]).maybeSingle();
  return data as any;
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const a = await getArticle(slug);
  return a ? { title: a.title, description: a.summary ?? undefined } : { title: "News" };
}

export default async function ArticlePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const a = await getArticle(slug);
  if (!a) notFound();

  const sb = supabasePublic();
  const { data: vs } = await sb.from("news_article_stats").select("views").eq("article_id", a.id).maybeSingle();
  const { data: more } = await sb.from("news_articles").select("slug,title,published_at")
    .in("status", ["published", "scheduled"]).neq("slug", slug)
    .order("published_at", { ascending: false, nullsFirst: false }).limit(3);

  const colorRe = [/^#[0-9a-f]{3,8}$/i, /^rgba?\([\d\s,.%]+\)$/i];
  const clean = sanitizeHtml(a.body_html ?? "", {
    allowedTags: sanitizeHtml.defaults.allowedTags.concat(["img", "h1", "h2", "h3", "h4", "iframe"]),
    allowedAttributes: {
      a: ["href", "target", "rel"],
      img: ["src", "alt", "width", "height"],
      iframe: ["src", "width", "height", "allowfullscreen", "frameborder", "title"],
      td: ["colspan", "rowspan"], th: ["colspan", "rowspan"],
      "*": ["style", "data-color"],
    },
    allowedStyles: {
      "*": {
        color: colorRe,
        "background-color": colorRe,
        "text-align": [/^(left|right|center|justify)$/],
        "font-size": [/^\d+(\.\d+)?(px|em|rem|%)$/],
        "font-weight": [/^(normal|bold|[1-9]00)$/],
        "font-style": [/^(normal|italic)$/],
        "text-decoration": [/^(none|underline|line-through)$/],
        "line-height": [/^\d+(\.\d+)?(px|em|rem|%)?$/],
      },
    },
    allowedIframeHostnames: ["www.youtube.com", "www.youtube-nocookie.com"],
    allowedSchemes: ["http", "https", "mailto"],
    allowedSchemesByTag: { img: ["https"] },
    transformTags: { a: sanitizeHtml.simpleTransform("a", { rel: "noopener noreferrer", target: "_blank" }) },
  });

  const cover = storageUrl("news", a.cover_path);
  const cat = Array.isArray(a.news_categories) ? a.news_categories[0] : a.news_categories;
  const tags = (a.news_article_tags ?? []).map((t: any) => (Array.isArray(t.news_tags) ? t.news_tags[0] : t.news_tags)).filter(Boolean);

  return (
    <article className="mx-auto max-w-3xl space-y-6 px-4 py-8">
      <Link href="/news" className="text-xs font-bold uppercase tracking-widest text-gold">← All news</Link>
      <header className="space-y-3">
        <p className="text-[11px] font-bold uppercase tracking-widest text-gold">
          {[cat?.name, a.byline ? `By ${a.byline}` : null, a.published_at ? fmtDate(a.published_at) : null].filter(Boolean).join(" · ")}
        </p>
        <ViewCount id={a.id} initial={Number(vs?.views ?? 0)} track />
        <h1 className="font-display text-4xl font-bold uppercase leading-tight sm:text-5xl">{a.title}</h1>
        {a.summary && <p className="text-lg text-muted">{a.summary}</p>}
      </header>
      {cover && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={cover} alt={a.cover_alt ?? ""} className="w-full object-cover" />
      )}
      <div className="cw-prose" dangerouslySetInnerHTML={{ __html: clean }} />
      {tags.length > 0 && (
        <div className="flex flex-wrap gap-2 pt-2">{tags.map((t: any) => <Badge key={t.slug}>{t.name}</Badge>)}</div>
      )}
      {(more ?? []).length > 0 && (
        <aside className="cw-panel space-y-2 p-4">
          <h2 className="text-xs font-bold uppercase tracking-widest text-gold">More news</h2>
          {(more ?? []).map((x: any) => (
            <Link key={x.slug} href={`/news/${x.slug}`} className="block text-sm font-medium hover:text-gold">{x.title}</Link>
          ))}
        </aside>
      )}
    </article>
  );
}