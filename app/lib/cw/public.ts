import { createClient } from "@supabase/supabase-js";

// Public (anonymous) read-only client for server pages. Uses schema cw, no cookies.
export function supabasePublic() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
  const key = (process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY)!;
  return createClient(url, key, {
    db: { schema: "cw" },
    auth: { persistSession: false, autoRefreshToken: false },
  });
}