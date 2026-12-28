"use client";

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState, ReactNode } from "react";
import type { User } from "@supabase/supabase-js";
import { supabaseBrowser } from "@/lib/cw/browser";

type Theme = "dark" | "light";
type Profile = {
  id: string;
  player_code: string;
  display_name: string;
  avatar_path: string | null;
  profile_completed: boolean;
};
type Access = { is_owner: boolean; permissions: string[] } | null;

const ThemeContext = createContext<{ theme: Theme; toggleTheme: () => void; setTheme: (t: Theme) => void }>({
  theme: "dark",
  toggleTheme: () => {},
  setTheme: () => {},
});

const AuthContext = createContext<{
  user: User | null;
  profile: Profile | null;
  access: Access;
  loading: boolean;
  can: (permission: string) => boolean;
  refresh: () => Promise<void>;
  signOut: () => Promise<void>;
}>({
  user: null,
  profile: null,
  access: null,
  loading: true,
  can: () => false,
  refresh: async () => {},
  signOut: async () => {},
});

export const useTheme = () => useContext(ThemeContext);
export const useAuth = () => useContext(AuthContext);

function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setThemeState] = useState<Theme>("dark");

  useEffect(() => {
    const stored = localStorage.getItem("cw_theme_preference") as Theme | null;
    const t: Theme = stored === "light" ? "light" : "dark";
    setThemeState(t);
    document.documentElement.classList.toggle("dark", t === "dark");
  }, []);

  const setTheme = useCallback((next: Theme) => {
    const apply = () => {
      setThemeState(next);
      localStorage.setItem("cw_theme_preference", next);
      document.documentElement.classList.toggle("dark", next === "dark");
    };
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const doc = document as any;
    if (doc.startViewTransition && !reduced) doc.startViewTransition(apply);
    else apply();
  }, []);

  const toggleTheme = useCallback(() => setTheme(theme === "dark" ? "light" : "dark"), [theme, setTheme]);

  return <ThemeContext.Provider value={{ theme, toggleTheme, setTheme }}>{children}</ThemeContext.Provider>;
}

function AuthProvider({ children }: { children: ReactNode }) {
  const supabase = useMemo(() => supabaseBrowser(), []);
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [access, setAccess] = useState<Access>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(
    async (u: User | null) => {
      if (!u) {
        setProfile(null);
        setAccess(null);
        return;
      }
      const cols = "id, player_code, display_name, avatar_path, profile_completed";
      let { data: p } = await supabase.from("profiles").select(cols).eq("id", u.id).maybeSingle();
      if (!p) {
        await supabase.rpc("ensure_profile");
        ({ data: p } = await supabase.from("profiles").select(cols).eq("id", u.id).maybeSingle());
      }
      const { data: a } = await supabase
        .from("admin_users")
        .select("is_owner, permissions, is_active")
        .eq("user_id", u.id)
        .maybeSingle();
      setProfile((p as Profile) ?? null);
      setAccess(a && a.is_active ? { is_owner: a.is_owner, permissions: a.permissions ?? [] } : null);
    },
    [supabase]
  );

  useEffect(() => {
    let alive = true;
    supabase.auth.getSession().then(async ({ data }) => {
      if (!alive) return;
      const u = data.session?.user ?? null;
      setUser(u);
      await load(u);
      if (alive) setLoading(false);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      const u = session?.user ?? null;
      setUser(u);
      setTimeout(() => {
        load(u);
      }, 0);
    });
    return () => {
      alive = false;
      sub.subscription.unsubscribe();
    };
  }, [supabase, load]);

  const can = useCallback(
    (permission: string) => !!access && (access.is_owner || access.permissions.includes(permission)),
    [access]
  );
  const refresh = useCallback(async () => load(user), [load, user]);
  const signOut = useCallback(async () => {
    await supabase.auth.signOut();
    window.location.href = "/";
  }, [supabase]);

  return (
    <AuthContext.Provider value={{ user, profile, access, loading, can, refresh, signOut }}>
      {children}
    </AuthContext.Provider>
  );
}

export default function Providers({ children }: { children: ReactNode }) {
  return (
    <ThemeProvider>
      <AuthProvider>{children}</AuthProvider>
    </ThemeProvider>
  );
}