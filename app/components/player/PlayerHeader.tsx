import React from "react";
import Avatar from "../ui/Avatar";

export default function PlayerHeader({ p, contact, actions }: { p: any; contact?: any; actions?: React.ReactNode }) {
  const wa = contact?.whatsapp ? `https://wa.me/${String(contact.whatsapp).replace(/\D/g, "").replace(/^8800/, "880")}` : null;
  const links = [
    contact?.facebook_url ? { href: contact.facebook_url as string, label: "Facebook" } : null,
    wa ? { href: wa, label: "WhatsApp" } : null,
  ].filter(Boolean) as { href: string; label: string }[];

  return (
    <header className="cw-panel flex flex-col items-center gap-5 p-6 text-center sm:flex-row sm:text-left">
      <Avatar path={p.avatar_path} name={p.display_name} size={104} ring />
      <div className="min-w-0 flex-1 space-y-2">
        <p className="text-xs font-bold uppercase tracking-widest text-gold">{p.player_code}</p>
        <h1 className="font-display text-4xl font-bold uppercase">
          <span className="cw-gold-text">{p.display_name}</span>
        </h1>
        <p className="text-sm text-muted">{[p.device, p.city, p.konami_uid ? `Konami UID: ${p.konami_uid}` : null].filter(Boolean).join(" · ")}</p>
        {contact?.discord && <p className="text-xs text-muted">Discord: {contact.discord}</p>}
        {links.length > 0 && (
          <div className="flex flex-wrap justify-center gap-2 sm:justify-start">
            {links.map((l) => (
              <a key={l.label} href={l.href} target="_blank" rel="noopener noreferrer nofollow"
                className="cw-btn-ghost px-3 py-1.5 text-xs font-bold uppercase tracking-wider">
                {l.label}
              </a>
            ))}
          </div>
        )}
        {actions}
      </div>
    </header>
  );
}