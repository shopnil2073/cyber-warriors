import React from "react";
import { storageUrl } from "../../lib/cw/format";

export default function Avatar({
  path, name, size = 40, ring = false,
}: { path?: string | null; name?: string | null; size?: number; ring?: boolean }) {
  const url = storageUrl("avatars", path);
  const initials = (name ?? "?").split(/\s+/).slice(0, 2).map((s) => s[0]).join("").toUpperCase();
  return (
    <span
      style={{ width: size, height: size }}
      className={`grid shrink-0 place-items-center overflow-hidden rounded-full bg-current/10 font-bold text-gold ${
        ring ? "ring-2 ring-[#d4af37]" : "ring-1 ring-current/20"
      }`}
    >
      {url ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={url} alt="" className="h-full w-full object-cover" loading="lazy" />
      ) : (
        <span style={{ fontSize: size * 0.4 }}>{initials}</span>
      )}
    </span>
  );
}