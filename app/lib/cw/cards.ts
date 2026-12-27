import { toPng } from "html-to-image";

export type Theme = "dark" | "light";
export type Adjust = { x: number; y: number; zoom: number };
export const NO_ADJUST: Adjust = { x: 0, y: 0, zoom: 1 };

export const PALETTE = {
  dark: { bg: "#0b0b0d", panel: "#16161a", fg: "#ffffff", muted: "#a1a1aa", gold: "#d4af37", gold2: "#f3d98a", line: "rgba(212,175,55,0.55)", line2: "rgba(212,175,55,0.2)", glow: "rgba(212,175,55,0.22)", ov: "11,11,13" },
  light: { bg: "#faf7ef", panel: "#ffffff", fg: "#111111", muted: "#555555", gold: "#a8841a", gold2: "#d4af37", line: "rgba(168,132,26,0.6)", line2: "rgba(168,132,26,0.25)", glow: "rgba(212,175,55,0.25)", ov: "250,247,239" },
} as const;

export const initials = (n?: string | null) =>
  (n ?? "?").trim().split(/\s+/).slice(0, 2).map((s) => s[0]).join("").toUpperCase();

export const fileSafe = (s: string) =>
  s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40) || "card";

export function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result));
    r.onerror = () => reject(new Error("Could not read the file"));
    r.readAsDataURL(file);
  });
}

// images are converted to data URLs so the PNG export never hits a cross-origin problem
export async function toDataUrl(url: string): Promise<string> {
  const res = await fetch(url, { mode: "cors" });
  if (!res.ok) throw new Error("Image could not be loaded");
  const blob = await res.blob();
  return new Promise<string>((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result));
    r.onerror = () => reject(new Error("Image read failed"));
    r.readAsDataURL(blob);
  });
}

export async function exportPng(node: HTMLElement, w: number, h: number, filename: string) {
  const opts = { width: w, height: h, pixelRatio: 1, cacheBust: true, style: { transform: "none" } };
  await toPng(node, opts); // warm-up: loads fonts and images
  const url = await toPng(node, opts);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
}