import { createHash } from "node:crypto";
import { NextResponse } from "next/server";
import { supabasePublic } from "../../../lib/cw/public";

export const runtime = "nodejs";

const BOT = /bot|crawl|spider|slurp|preview|facebookexternalhit|whatsapp|telegram|discord|headless|lighthouse|pingdom|uptime|monitor|curl|wget|python|httpclient|axios|node-fetch|go-http|java\//i;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function POST(req: Request) {
  const none = NextResponse.json({ counted: false });
  const secret = process.env.NEWS_VIEW_SECRET;
  if (!secret) return none;

  // only our own pages may report views
  const host = req.headers.get("host") ?? "";
  const origin = req.headers.get("origin");
  if (origin) {
    try { if (new URL(origin).host !== host) return NextResponse.json({ counted: false }, { status: 403 }); }
    catch { return none; }
  }

  let body: any;
  try { body = await req.json(); } catch { return none; }
  const id = String(body?.id ?? "");
  if (!UUID.test(id)) return none;

  const ua = req.headers.get("user-agent") ?? "";
  if (!ua || BOT.test(ua)) return none;

  // privacy-friendly visitor id: a daily-changing hash, nothing personal is stored
  const ip = (req.headers.get("x-forwarded-for") ?? "").split(",")[0].trim() || req.headers.get("x-real-ip") || "0";
  const day = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Dhaka" });
  const visitor = createHash("sha256").update(`${secret}|${day}|${ip}|${ua}`).digest("hex").slice(0, 32);

  const device = /iPad|Tablet/i.test(ua) ? "tablet" : /Mobi|Android|iPhone/i.test(ua) ? "mobile" : "desktop";
  let ref = String(body?.ref ?? "").toLowerCase().replace(/^www\./, "").slice(0, 80);
  if (ref && ref === host.toLowerCase().replace(/^www\./, "")) ref = "internal";
  const country = req.headers.get("x-vercel-ip-country") ?? "";

  const { data, error } = await supabasePublic().rpc("record_news_view", {
    p_secret: secret, p_article: id, p_visitor: visitor, p_device: device, p_referrer: ref || "direct", p_country: country,
  });
  if (error) return none;
  return NextResponse.json(data);
}