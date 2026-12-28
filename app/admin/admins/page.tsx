"use client";

import React, { useCallback, useEffect, useState } from "react";
import { supabaseBrowser } from "../../lib/cw/browser";
import { useAuth } from "../../providers";
import { Badge, EmptyState, SectionTitle } from "../../components/ui/Section";
import { Field, Notice, inputCls } from "../../components/ui/auth-ui";

const PERMS = [
  { id: "dashboard", label: "Dashboard, home slides, site settings" },
  { id: "news", label: "News" },
  { id: "players", label: "Players" },
  { id: "tournaments", label: "Tournaments & fixtures" },
  { id: "results", label: "Results & Auto Win" },
  { id: "admins", label: "View the admin list" },
];

function PermBoxes({ value, onChange, disabled }: { value: string[]; onChange: (v: string[]) => void; disabled?: boolean }) {
  return (
    <div className="grid gap-1.5 sm:grid-cols-2">
      {PERMS.map((p) => (
        <label key={p.id} className="flex items-center gap-2 text-sm">
          <input type="checkbox" disabled={disabled} checked={value.includes(p.id)}
            onChange={(e) => onChange(e.target.checked ? [...value, p.id] : value.filter((x) => x !== p.id))} />
          {p.label}
        </label>
      ))}
    </div>
  );
}

function AdminRow({ a, name, owner, onDone, onMsg }: {
  a: any; name?: string; owner: boolean; onDone: () => void; onMsg: (k: "ok" | "error", t: string) => void;
}) {
  const sb = supabaseBrowser();
  const [perms, setPerms] = useState<string[]>(a.permissions);
  const changed = [...perms].sort().join() !== [...a.permissions].sort().join();

  async function save() {
    const { error } = await sb.rpc("grant_admin", { p_email: a.email, p_permissions: perms });
    error ? onMsg("error", error.message) : (onMsg("ok", "Permissions updated."), onDone());
  }
  async function revoke() {
    if (!confirm(`Remove admin access for ${a.email}?`)) return;
    const { error } = await sb.rpc("revoke_admin", { p_user: a.user_id, p_email: null });
    error ? onMsg("error", error.message) : (onMsg("ok", "Admin access removed."), onDone());
  }

  return (
    <div className="cw-panel space-y-3 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0">
          <p className="truncate font-bold">{name ?? "Admin"} {a.is_owner && <Badge tone="gold">Owner</Badge>}</p>
          <p className="truncate text-xs text-muted">{a.email}</p>
        </div>
        {owner && !a.is_owner && (
          <div className="flex gap-2">
            <button onClick={save} disabled={!changed} className="cw-btn-gold px-3 py-1.5 text-xs font-bold uppercase disabled:opacity-40">Save</button>
            <button onClick={revoke} className="cw-btn-ghost px-3 py-1.5 text-xs font-bold uppercase text-live">Remove</button>
          </div>
        )}
      </div>
      {a.is_owner ? <p className="text-xs text-muted">Full access to everything.</p>
        : <PermBoxes value={perms} onChange={setPerms} disabled={!owner} />}
    </div>
  );
}

export default function AdminAdmins() {
  const { access, can, loading } = useAuth();
  const sb = supabaseBrowser();
  const owner = !!access?.is_owner;
  const [admins, setAdmins] = useState<any[] | null>(null);
  const [invites, setInvites] = useState<any[]>([]);
  const [names, setNames] = useState<Record<string, string>>({});
  const [email, setEmail] = useState("");
  const [perms, setPerms] = useState<string[]>([]);
  const [msg, setMsg] = useState<{ kind: "ok" | "error"; text: string } | null>(null);

  const load = useCallback(async () => {
    const [a, i] = await Promise.all([
      sb.from("admin_users").select("*").eq("is_active", true).order("created_at"),
      sb.from("admin_invites").select("*").order("created_at"),
    ]);
    const list = a.data ?? [];
    const nm: Record<string, string> = {};
    if (list.length) {
      const { data: p } = await sb.from("profiles").select("id,display_name").in("id", list.map((x: any) => x.user_id));
      (p ?? []).forEach((x: any) => (nm[x.id] = x.display_name));
    }
    setNames(nm); setAdmins(list); setInvites(i.data ?? []);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { load(); }, [load]);

  async function add(e: React.FormEvent) {
    e.preventDefault();
    const { data, error } = await sb.rpc("grant_admin", { p_email: email, p_permissions: perms });
    if (error) return setMsg({ kind: "error", text: error.message });
    setMsg({ kind: "ok", text: data === "granted" ? "Admin access granted." : "Invite saved. Access starts when this email registers and confirms it." });
    setEmail(""); setPerms([]); load();
  }
  async function cancelInvite(em: string) {
    const { error } = await sb.rpc("revoke_admin", { p_user: null, p_email: em });
    setMsg(error ? { kind: "error", text: error.message } : { kind: "ok", text: "Invite removed." });
    load();
  }

  if (loading) return null;
  if (!owner && !can("admins")) return <p className="text-sm text-muted">You do not have access to this page.</p>;

  return (
    <div className="space-y-5">
      <SectionTitle title="Admins" />
      {msg && <Notice kind={msg.kind}>{msg.text}</Notice>}
      {!owner && <p className="text-xs text-muted">Only the owner can add, change or remove admins.</p>}

      {owner && (
        <form onSubmit={add} className="cw-panel space-y-4 p-5">
          <h3 className="text-xs font-bold uppercase tracking-widest text-gold">Add an admin</h3>
          <Field label="Email" hint="The person must have (or create) a Cyber Warriors account with this email.">
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required className={inputCls} />
          </Field>
          <PermBoxes value={perms} onChange={setPerms} />
          <button type="submit" className="cw-btn-gold px-5 py-2.5 text-xs font-bold uppercase">Grant access</button>
        </form>
      )}

      {!admins ? <p className="text-sm text-muted">Loading...</p> : admins.length === 0 ? <EmptyState text="No admins." /> : (
        <div className="space-y-3">
          {admins.map((a) => (
            <AdminRow key={`${a.user_id}-${a.permissions.join()}`} a={a} name={names[a.user_id]} owner={owner}
              onDone={load} onMsg={(kind, text) => setMsg({ kind, text })} />
          ))}
        </div>
      )}

      {owner && invites.length > 0 && (
        <div className="space-y-2">
          <h3 className="text-xs font-bold uppercase tracking-widest text-gold">Pending invites</h3>
          {invites.map((i) => (
            <div key={i.email} className="cw-panel flex flex-wrap items-center justify-between gap-2 p-3 text-sm">
              <span>{i.email} <span className="text-xs text-muted">({i.permissions.join(", ") || "no permissions"})</span></span>
              <button onClick={() => cancelInvite(i.email)} className="cw-btn-ghost px-3 py-1.5 text-xs font-bold uppercase text-live">Cancel invite</button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}