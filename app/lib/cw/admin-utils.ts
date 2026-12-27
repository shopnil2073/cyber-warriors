export const slugify = (s: string) =>
  s.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 80);

// slug for names that have no latin letters (e.g. Bengali): stable fallback
export const slugOr = (s: string, prefix = "x") => {
  const v = slugify(s);
  if (v) return v;
  let h = 0;
  for (const c of s) h = (h * 31 + c.charCodeAt(0)) | 0;
  return `${prefix}-${Math.abs(h).toString(36)}`;
};

export const toInput = (iso?: string | null) =>
  iso ? new Date(iso).toLocaleString("sv-SE", { timeZone: "Asia/Dhaka" }).slice(0, 16).replace(" ", "T") : "";
export const fromInput = (v: string) => (v ? new Date(`${v}:00+06:00`).toISOString() : null);