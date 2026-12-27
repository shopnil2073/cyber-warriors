"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "../providers";

const NAV = [
  { href: "/admin", label: "Dashboard", perm: "dashboard", exact: true },
  { href: "/admin/tournaments", label: "Tournaments", perm: "tournaments" },
  { href: "/admin/results", label: "Results", perm: "results" },
  { href: "/admin/news", label: "News", perm: "news" },
  { href: "/admin/slides", label: "Home slides", perm: "dashboard" },
  { href: "/admin/cards", label: "Cards", perm: "dashboard" },
  { href: "/admin/players", label: "Players", perm: "players" },
  { href: "/admin/settings", label: "Settings", perm: "dashboard" },
  { href: "/admin/admins", label: "Admins", perm: "admins" },
];

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const { user, loading, access, can } = useAuth();
  const pathname = usePathname();

  if (loading) return <p className="p-10 text-center text-sm text-muted">Loading...</p>;
  if (!user || !access) {
    return (
      <div className="mx-auto max-w-md p-10 text-center">
        <p className="text-sm text-muted">You do not have access to the admin panel.</p>
        <Link href="/" className="mt-4 inline-block text-gold underline">Back to home</Link>
      </div>
    );
  }

  const items = NAV.filter((n) => can(n.perm));
  const on = (n: (typeof NAV)[number]) => (n.exact ? pathname === n.href : pathname === n.href || pathname.startsWith(n.href + "/"));

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 md:grid md:grid-cols-[190px_1fr] md:gap-6">
      <nav className="mb-5 flex gap-2 overflow-x-auto md:mb-0 md:flex-col md:self-start">
        {items.map((n) => (
          <Link key={n.href} href={n.href}
            className={`whitespace-nowrap px-4 py-2.5 text-xs font-bold uppercase tracking-wider ${on(n) ? "cw-btn-gold" : "cw-btn-ghost"}`}>
            {n.label}
          </Link>
        ))}
      </nav>
      <section className="min-w-0">{children}</section>
    </div>
  );
}