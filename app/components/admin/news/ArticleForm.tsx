"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabaseBrowser } from "../../../lib/cw/browser";
import { fromInput, slugOr, slugify, toInput } from "../../../lib/cw/admin-utils";
import { storageUrl } from "../../../lib/cw/format";
import { Field, Notice, inputCls } from "../../ui/auth-ui";
import RichEditor, { type EditorValue } from "./RichEditor";

const nul = (v: string) => (v.trim() === "" ? null : v.trim());

export default function ArticleForm({ id }: { id?: string }) {
  const sb = supabaseBrowser();
  const router = useRouter();
  const [ready, setReady] = useState(!id);
  const [cats, setCats] = useState<any[]>([]);
  const [f, setF] = useState({ title: "", slug: "", summary: "", cover_path: "", cover_alt: "", category_id: "", status: "draft", scheduled: "" });
  const [slugTouched, setSlugTouched] = useState(!!id);
  const [tags, setTags] = useState("");
  const [init, setInit] = useState<{ json?: any; html?: string }>({});
  const bodyRef = useRef<EditorValue>({ json: null, html: "" }); // no re-render on every editor keystroke
  const onBody = useCallback((v: EditorValue) => { bodyRef.current = v; }, []);
  const [newCat, setNewCat] = useState("");
  const [msg, setMsg] = useState<{ kind: "ok" | "error"; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof f, v: string) => setF((p) => ({ ...p, [k]: v }));

  useEffect(() => {
    (async () => {
      const { data: c } = await sb.from("news_categories").select("id,name,slug").order("name");
      setCats(c ?? []);
      if (!id) return;
      const { data: a } = await sb.from("news_articles").select("*, news_article_tags(news_tags(name))").eq("id", id).maybeSingle();
      if (!a) return setMsg({ kind: "error", text: "Article not found." });
      setF({
        title: a.title, slug: a.slug, summary: a.summary ?? "", cover_path: a.cover_path ?? "", cover_alt: a.cover_alt ?? "",
        category_id: a.category_id ?? "", status: a.status, scheduled: toInput(a.scheduled_at),
      });
      setTags((a.news_article_tags ?? []).map((x: any) => (Array.isArray(x.news_tags) ? x.news_tags[0]?.name : x.news_tags?.name)).filter(Boolean).join(", "));
      setInit({ json: a.body_json ?? undefined, html: a.body_html });
      bodyRef.current = { json: a.body_json, html: a.body_html };
      setReady(true);
    })();
  }, [id]); // eslint-disable-line react-hooks/exhaustive-deps

  async function uploadCover(file?: File) {
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) return setMsg({ kind: "error", text: "Cover must be JPG, PNG or WebP." });
    if (file.size > 5 * 1024 * 1024) return setMsg({ kind: "error", text: "Cover must be under 5 MB." });
    const ext = file.type === "image/png" ? "png" : file.type === "image/webp" ? "webp" : "jpg";
    const path = `covers/${crypto.randomUUID()}.${ext}`;
    const { error } = await sb.storage.from("news").upload(path, file, { contentType: file.type });
    if (error) return setMsg({ kind: "error", text: error.message });
    set("cover_path", path);
  }

  async function addCategory() {
    const name = newCat.trim();
    if (name.length < 2) return;
    const { data, error } = await sb.from("news_categories").insert({ name, slug: slugOr(name, "cat") }).select("id,name,slug").single();
    if (error) return setMsg({ kind: "error", text: error.message });
    setCats((c) => [...c, data]);
    set("category_id", data.id);
    setNewCat("");
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);
    if (f.title.trim().length < 3) return setMsg({ kind: "error", text: "The title must be at least 3 characters." });
    const slug = slugify(f.slug) || slugOr(f.title, "news");
    const body = bodyRef.current;
    const empty = body.html.replace(/<[^>]*>/g, "").trim().length === 0 && !body.html.includes("<img");
    if (f.status !== "draft" && empty) return setMsg({ kind: "error", text: "Write the article body before publishing." });
    if (f.status === "scheduled" && !f.scheduled) return setMsg({ kind: "error", text: "Choose the publish date and time." });

    setBusy(true);
    const row: any = {
      title: f.title.trim(), slug, summary: nul(f.summary), cover_path: nul(f.cover_path), cover_alt: nul(f.cover_alt),
      category_id: f.category_id || null, status: f.status,
      scheduled_at: f.status === "scheduled" ? fromInput(f.scheduled) : null,
      body_json: body.json, body_html: body.html,
    };
    if (f.status === "scheduled") row.published_at = fromInput(f.scheduled);

    let articleId = id;
    if (id) {
      const { error } = await sb.from("news_articles").update(row).eq("id", id);
      if (error) { setBusy(false); return setMsg({ kind: "error", text: error.code === "23505" ? "This slug is already used." : error.message }); }
    } else {
      const { data, error } = await sb.from("news_articles").insert(row).select("id").single();
      if (error) { setBusy(false); return setMsg({ kind: "error", text: error.code === "23505" ? "This slug is already used." : error.message }); }
      articleId = data.id;
    }
    set("slug", slug);

    const names = [...new Set(tags.split(",").map((s) => s.trim()).filter((s) => s.length >= 2 && s.length <= 40))].slice(0, 10);
    await sb.from("news_article_tags").delete().eq("article_id", articleId!);
    if (names.length) {
      const { data: tg, error } = await sb.from("news_tags")
        .upsert(names.map((n) => ({ name: n, slug: slugOr(n, "tag") })), { onConflict: "slug" }).select("id");
      if (error) { setBusy(false); return setMsg({ kind: "error", text: error.message }); }
      await sb.from("news_article_tags").insert((tg ?? []).map((x: any) => ({ article_id: articleId, tag_id: x.id })));
    }

    setBusy(false);
    if (!id) return router.replace(`/admin/news/${articleId}`);
    setMsg({ kind: "ok", text: "Saved." });
  }

  if (!ready) return <p className="text-sm text-muted">{msg ? msg.text : "Loading..."}</p>;

  const cover = storageUrl("news", f.cover_path);
  return (
    <form onSubmit={save} className="space-y-5">
      <Link href="/admin/news" className="text-xs font-bold uppercase tracking-widest text-gold">← News</Link>
      {msg && (
        <Notice kind={msg.kind}>
          {msg.text}
          {msg.kind === "ok" && f.status === "published" && <> <Link href={`/news/${f.slug}`} className="underline">View article</Link></>}
        </Notice>
      )}

      <div className="cw-panel grid gap-4 p-5 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <Field label="Title" required>
            <input value={f.title} maxLength={200} className={inputCls}
              onChange={(e) => { const v = e.target.value; setF((p) => ({ ...p, title: v, slug: slugTouched ? p.slug : slugify(v) })); }} />
          </Field>
        </div>
        <Field label="Slug (URL)" hint="/news/your-slug. Empty = generated automatically.">
          <input value={f.slug} className={inputCls} autoCapitalize="off"
            onChange={(e) => { setSlugTouched(true); set("slug", e.target.value); }}
            onBlur={() => set("slug", slugify(f.slug))} />
        </Field>
        <Field label="Category">
          <select value={f.category_id} className={inputCls} onChange={(e) => set("category_id", e.target.value)}>
            <option value="">No category</option>
            {cats.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </Field>
        <div className="flex gap-2 sm:col-span-2">
          <input value={newCat} onChange={(e) => setNewCat(e.target.value)} placeholder="New category name" maxLength={60} className={inputCls} />
          <button type="button" onClick={addCategory} className="cw-btn-ghost shrink-0 px-4 text-xs font-bold uppercase">Add category</button>
        </div>
        <div className="sm:col-span-2">
          <Field label="Summary" hint="Shown on cards and in search results (max 500)">
            <textarea rows={3} value={f.summary} maxLength={500} className={inputCls} onChange={(e) => set("summary", e.target.value)} />
          </Field>
        </div>
        <div className="space-y-2 sm:col-span-2">
          <Field label="Cover image">
            <input type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => uploadCover(e.target.files?.[0])}
              className="block text-sm text-muted file:mr-3 file:border-0 file:bg-elevated file:px-3 file:py-2 file:font-bold file:text-gold" />
          </Field>
          {cover && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={cover} alt="" className="aspect-video w-full max-w-sm object-cover" />
          )}
          <input value={f.cover_alt} maxLength={200} placeholder="Cover description (alt text, optional)" className={inputCls}
            onChange={(e) => set("cover_alt", e.target.value)} />
        </div>
        <div className="sm:col-span-2">
          <Field label="Tags" hint="Comma separated, e.g. results, eFootball, announcement">
            <input value={tags} className={inputCls} onChange={(e) => setTags(e.target.value)} />
          </Field>
        </div>
      </div>

      <RichEditor initial={init} onChange={onBody} />

      <div className="cw-panel grid gap-4 p-5 sm:grid-cols-2">
        <Field label="Status">
          <select value={f.status} className={inputCls} onChange={(e) => set("status", e.target.value)}>
            <option value="draft">Draft (hidden)</option>
            <option value="published">Published</option>
            <option value="scheduled">Scheduled</option>
            <option value="unpublished">Unpublished (hidden)</option>
          </select>
        </Field>
        {f.status === "scheduled" && (
          <Field label="Publish at (BD time)" required>
            <input type="datetime-local" value={f.scheduled} className={inputCls} onChange={(e) => set("scheduled", e.target.value)} />
          </Field>
        )}
        <button type="submit" disabled={busy} className="cw-btn-gold px-6 py-2.5 text-sm font-bold uppercase disabled:opacity-60 sm:col-span-2">
          {busy ? "Saving..." : "Save article"}
        </button>
      </div>
    </form>
  );
}