"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "motion/react";
import { useAuth } from "@/providers";
import { publicUrl } from "@/lib/cw/storage";
import { IconChart, IconHome, IconNews, IconTrophy, IconUser } from "./Icons";

export default function BottomDock() {
  const pathname = usePathname();
  const { user, profile } = useAuth();
  const avatar = publicUrl("avatars", profile?.avatar_path);

  const items = [
    { href: "/", label: "Home", icon: <IconHome /> },
    { href: "/event", label: "Event", icon: <IconTrophy /> },
    { href: "/ranking", label: "Ranking", icon: <IconChart /> },
    { href: "/news", label: "News", icon: <IconNews /> },
    user
      ? {
          href: "/profile",
          label: "Profile",
          icon: avatar ? <img src={avatar} alt="" className="h-6 w-6 rounded-full object-cover" /> : <IconUser />,
        }
      : { href: "/sign-in", label: "Sign In", icon: <IconUser /> },
  ];

  const isActive = (href: string) =>
    href === "/"
      ? pathname === "/"
      : pathname === href ||
        pathname.startsWith(href + "/") ||
        (href === "/sign-in" && (pathname === "/register" || pathname === "/reset-password"));

  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-0 bottom-0 z-50 border-t border-line bg-surface/90 pb-[env(safe-area-inset-bottom)] backdrop-blur-md"
    >
      <ul className="mx-auto flex max-w-6xl items-stretch justify-around md:gap-2">
        {items.map((it) => {
          const on = isActive(it.href);
          return (
            <li key={it.href} className="relative">
              <Link
                href={it.href}
                className={`flex min-w-[62px] flex-col items-center gap-0.5 px-3 py-2 text-[10px] font-bold uppercase tracking-wider transition-colors md:min-w-[72px] ${
                  on ? "text-gold" : "text-muted hover:text-ink"
                }`}
              >
                {it.icon}
                <span>{it.label}</span>
                {on && <motion.span layoutId="dock-active" className="absolute inset-x-4 -top-px h-0.5 rounded bg-gold md:inset-x-5 md:top-0" />}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}