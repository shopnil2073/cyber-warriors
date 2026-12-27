"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabaseBrowser } from "../../../lib/cw/browser";
import { useAuth } from "../../../providers";
import { FORMATS, METHOD_LABEL, STRUCTURE_LABEL } from "../../../lib/cw/labels";
import { Field, Notice, inputCls } from "../../../components/ui/auth-ui";
import { SectionTitle } from "../../../components/ui/Section";

const slugify = (s: string) => s.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 80);
const defaultProfile = (format: string) => (format === "solo" || format === "2man" ? "solo_duo_v1" : "standard_v1");
const nul = (v: string) => (v.trim() === "" ? null : v.trim());

export default function NewTournament() {
  const router = useRouter();
  const { can, loading } = useAuth();
  const [rules, setRules] = useState<any[]>([]);
  const [slugTouched, setSlugTouched] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [f, setF] = useState({
    name: "", slug: "", format: "solo", structure: "single_rr", rule_profile: "solo_duo_v1",
    knockout_method: "match_wins", groups_count: "2", qualifiers: "2",
    start_date: "", end_date: "", max_entries: "", prize_text: "", description: "", evidence_required: false,
  });
  const set = (k: keyof typeof f, v: any) => setF((p) => ({ ...p, [k]: v }));

  useEffect(() => {
    supabaseBrowser().from("rule_profiles").select("key,name,knockout_method_selectable").eq("is_active", true)
      .then(({ data }) => setRules(data ?? []));
  }, []);

  if (loading) return null;
  if (!can("tournaments")) return <p className="text-sm text-muted">You do not have the Tournaments permission.</p>;

  const hasKo = f.structure === "knockout" || f.structure === "groups_knockout";
  const profile = rules.find((r) => r.key === f.rule_profile);
  const methodApplies = hasKo && !!profile?.knockout_method_selectable;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (f.name.trim().length < 3) return setError("Name must be at least 3 characters.");
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(f.slug)) return setError("Slug: lowercase letters, numbers and hyphens only.");
    setBusy(true);
    const { data, error: err } = await supabaseBrowser().from("tournaments").insert({
      name: f.name.trim(), slug: f.slug, format: f.format, structure: f.structure, status: "draft",
      rule_profile: f.rule_profile,
      knockout_method: methodApplies ? f.knockout_method : null,
      groups_count: f.structure === "groups_knockout" ? Number(f.groups_count) : null,
      qualifiers_per_group: f.structure === "groups_knockout" ? Number(f.qualifiers) : null,
      start_date: nul(f.start_date), end_date: nul(f.end_date),
      max_entries: f.max_entries ? Number(f.max_entries) : null,
      prize_text: nul(f.prize_text), description: nul(f.description),
      evidence_required: f.evidence_required,
    }).select("id").single();
    if (err) {
      setBusy(false);
      return setError(err.code === "23505" ? "This slug is already used. Change the slug." : err.message);
    }
    router.push(`/admin/tournaments/${data.id}`);
  }

  return (
    <form onSubmit={submit} className="space-y-5">
      <SectionTitle title="New Tournament" />
      {error && <Notice kind="error">{error}</Notice>}
      <div className="cw-panel grid gap-4 p-5 sm:grid-cols-2">
        <Field label="Name" required>
          <input value={f.name} className={inputCls} maxLength={100}
            onChange={(e) => { set("name", e.target.value); if (!slugTouched) set("slug", slugify(e.target.value)); }} />
        </Field>
        <Field label="Slug (URL)" required hint="/event/your-slug">
          <input value={f.slug} className={inputCls} onChange={(e) => { setSlugTouched(true); set("slug", slugify(e.target.value)); }} />
        </Field>
        <Field label="Format" required>
          <select value={f.format} className={inputCls}
            onChange={(e) => { set("format", e.target.value); set("rule_profile", defaultProfile(e.target.value)); }}>
            {FORMATS.map((x) => <option key={x.id} value={x.id}>{x.label}</option>)}
          </select>
        </Field>
        <Field label="Structure" required>
          <select value={f.structure} className={inputCls} onChange={(e) => set("structure", e.target.value)}>
            {Object.entries(STRUCTURE_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </Field>
        <Field label="Rule profile" required hint="Solo/2-Man: two-match ties. Others: single match.">
          <select value={f.rule_profile} className={inputCls} onChange={(e) => set("rule_profile", e.target.value)}>
            {rules.map((r) => <option key={r.key} value={r.key}>{r.name}</option>)}
          </select>
        </Field>
        {methodApplies && (
          <Field label="Knockout winner method" required hint="Cannot be changed once ties exist.">
            <select value={f.knockout_method} className={inputCls} onChange={(e) => set("knockout_method", e.target.value)}>
              {Object.entries(METHOD_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
          </Field>
        )}
        {f.structure === "groups_knockout" && (
          <>
            <Field label="Number of groups" required>
              <input type="number" min={2} value={f.groups_count} className={inputCls} onChange={(e) => set("groups_count", e.target.value)} />
            </Field>
            <Field label="Qualifiers per group" required>
              <input type="number" min={1} value={f.qualifiers} className={inputCls} onChange={(e) => set("qualifiers", e.target.value)} />
            </Field>
          </>
        )}
        <Field label="Start date"><input type="date" value={f.start_date} className={inputCls} onChange={(e) => set("start_date", e.target.value)} /></Field>
        <Field label="End date"><input type="date" value={f.end_date} className={inputCls} onChange={(e) => set("end_date", e.target.value)} /></Field>
        <Field label="Max entries" hint="Leave empty for no limit.">
          <input type="number" min={2} value={f.max_entries} className={inputCls} onChange={(e) => set("max_entries", e.target.value)} />
        </Field>
        <Field label="Prize"><input value={f.prize_text} maxLength={300} className={inputCls} onChange={(e) => set("prize_text", e.target.value)} /></Field>
        <div className="sm:col-span-2">
          <Field label="Description">
            <textarea rows={4} value={f.description} maxLength={2000} className={inputCls} onChange={(e) => set("description", e.target.value)} />
          </Field>
        </div>
        <label className="flex items-center gap-2 text-sm sm:col-span-2">
          <input type="checkbox" checked={f.evidence_required} onChange={(e) => set("evidence_required", e.target.checked)} />
          Require screenshot evidence for every result
        </label>
      </div>
      <button type="submit" disabled={busy} className="cw-btn-gold px-6 py-2.5 text-sm font-bold uppercase disabled:opacity-60">
        {busy ? "Creating..." : "Create draft"}
      </button>
    </form>
  );
}