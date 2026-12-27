const TZ = "Asia/Dhaka";

export function storageUrl(bucket: string, path?: string | null): string | null {
  if (!path) return null;
  return `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/${bucket}/${path}`;
}

export function fmtDate(iso?: string | null) {
  return iso
    ? new Date(iso).toLocaleDateString("en-GB", { timeZone: TZ, day: "numeric", month: "short", year: "numeric" })
    : "TBA";
}

export function fmtTime(iso?: string | null) {
  return iso
    ? new Date(iso).toLocaleTimeString("en-GB", { timeZone: TZ, hour: "2-digit", minute: "2-digit" })
    : "TBA";
}

export function dayKey(iso: string) {
  return new Date(iso).toLocaleDateString("en-CA", { timeZone: TZ });
}

export function fmtDayLong(key: string) {
  return new Date(`${key}T12:00:00+06:00`).toLocaleDateString("en-GB", {
    timeZone: TZ, weekday: "long", day: "numeric", month: "long", year: "numeric",
  });
}

// for "date" columns such as tournaments.start_date (YYYY-MM-DD)
export function fmtPlainDate(d?: string | null) {
  return d
    ? new Date(`${d}T12:00:00+06:00`).toLocaleDateString("en-GB", { timeZone: TZ, day: "numeric", month: "short", year: "numeric" })
    : null;
}

export function cleanSearch(s?: string) {
  return (s ?? "").replace(/[%,()*\\]/g, " ").trim().slice(0, 40);
}