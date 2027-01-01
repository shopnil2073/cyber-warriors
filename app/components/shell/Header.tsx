"use client";

import React from "react";
import Link from "next/link";
import { useAuth } from "@/providers";
import ThemeSwitch from "./ThemeSwitch";
import AccountMenu from "./AccountMenu";
import HamburgerMenu from "./HamburgerMenu";
import BackButton from "./BackButton";
import Logo from "../ui/Logo";

export default function Header() {
  const { user, loading } = useAuth();

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-bg/80 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-4 px-4">
        <Link href="/" className="flex items-center gap-2">
          <Logo className="h-10 w-auto" />
          <span className="hidden font-display text-xl font-bold uppercase tracking-wide sm:block">
            Cyber <span className="cw-gold-text">Warriors</span>
          </span>
        </Link>
        <div className="ml-auto flex items-center gap-2">
          <ThemeSwitch />
          {loading ? (
            <div className="h-9 w-20" />
          ) : user ? (
            <AccountMenu />
          ) : (
            <Link href="/sign-in" className="cw-btn-gold">Sign In</Link>
          )}
          <HamburgerMenu />
          <BackButton />
        </div>
      </div>
    </header>
  );
}