"use client";

import React, { useState } from "react";
import { supabaseBrowser } from "../../lib/cw/browser";

export default function EvidenceLinks({ paths }: { paths: string[] }) {
  const [urls, setUrls] = useState<string[] | null>(null);
  const [err, setErr] = useState("");

  if (!paths?.length) return <span className="text-xs text-muted">No screenshots</span>;

  async function load() {
    const sb = supabaseBrowser();
    const res = await Promise.all(paths.map((p) => sb.storage.from("result-evidence").createSignedUrl(p, 600)));
    const bad = res.find((r) => r.error);
    if (bad?.error) return setErr(bad.error.message);
    setUrls(res.map((r) => r.data!.signedUrl));
  }

  if (!urls) {
    return (
      <span className="text-xs">
        <button onClick={load} className="font-bold uppercase text-gold underline">View screenshots ({paths.length})</button>
        {err && <span className="ml-2 text-live">{err}</span>}
      </span>
    );
  }
  return (
    <span className="flex flex-wrap gap-2 text-xs">
      {urls.map((u, i) => (
        <a key={u} href={u} target="_blank" rel="noopener noreferrer" className="font-bold uppercase text-gold underline">Screenshot {i + 1}</a>
      ))}
      <span className="text-muted">(links expire in 10 min)</span>
    </span>
  );
}