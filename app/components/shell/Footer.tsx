"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useAuth } from "@/providers";
import { supabaseBrowser } from "@/lib/cw/browser";
import Logo from "../ui/Logo";

type Social = { facebook_page?: string | null; facebook_group?: string | null; discord?: string | null };
type Settings = { club_name: string; club_location: string; social: Social };

const DEFAULTS: Settings = { club_name: "Cyber Warriors Club", club_location: "", social: {} };
let cache: Settings | null = null;

export default function Footer() {
  const { user } = useAuth();
  const [s, setS] = useState<Settings>(cache ?? DEFAULTS);

  useEffect(() => {
    if (cache) return;
    supabaseBrowser().from("site_settings").select("key,value")
      .in("key", ["club_name", "club_location", "social_links"])
      .then(({ data }) => {
        const m: Record<string, any> = {};
        (data ?? []).forEach((r: any) => (m[r.key] = r.value));
        cache = {
          club_name: m.club_name || DEFAULTS.club_name,
          club_location: m.club_location || "",
          social: m.social_links || {},
        };
        setS(cache);
      });
  }, []);

  const links = [
    { href: "/", label: "Home" },
    { href: "/event", label: "Event" },
    { href: "/ranking", label: "Ranking" },
    { href: "/news", label: "News" },
    user ? { href: "/profile", label: "Profile" } : { href: "/sign-in", label: "Sign In" },
  ];
  const socials = [
    { label: "Facebook Page", href: s.social.facebook_page },
    { label: "Facebook Group", href: s.social.facebook_group },
    { label: "Discord", href: s.social.discord },
  ].filter((x) => x.href) as { label: string; href: string }[];

  const [first, ...rest] = s.club_name.split(" ");

  return (
    <footer className="border-t border-line bg-surface">
      <div className="mx-auto flex max-w-6xl flex-col items-center gap-5 px-4 py-8 text-center md:flex-row md:justify-between md:text-left">
        <div className="flex items-center gap-3">
          <Logo className="h-12 w-auto" alt="" />
          <div>
            <p className="font-display text-xl font-bold uppercase tracking-wide">
              {first} {rest.length > 0 && <span className="cw-gold-text">{rest.join(" ")}</span>}
            </p>
            <p className="text-xs uppercase tracking-[0.25em] text-muted">
              Fight for glory{s.club_location ? ` · ${s.club_location}` : ""}
            </p>
          </div>
        </div>
        <div className="flex flex-col items-center gap-3">
          <nav className="flex flex-wrap justify-center gap-x-6 gap-y-2">
            {links.map((l) => (
              <Link key={l.href} href={l.href} className="text-sm font-semibold uppercase tracking-wide text-muted hover:text-gold">
                {l.label}
              </Link>
            ))}
          </nav>
          {socials.length > 0 && (
            <div className="flex flex-wrap justify-center gap-2">
              {socials.map((x) => (
                <a key={x.label} href={x.href} target="_blank" rel="noopener noreferrer"
                  className="cw-btn-ghost px-3 py-1.5 text-[11px] font-bold uppercase tracking-wider">
                  {x.label}
                </a>
              ))}
            </div>
          )}
        </div>
        <p className="text-xs text-muted">© {new Date().getFullYear()} {s.club_name}</p>
      </div>
    </footer>
  );
}