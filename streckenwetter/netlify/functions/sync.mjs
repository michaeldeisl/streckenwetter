// Streckenwetter Advanced – Synchronisierung von Flugzeugprofilen und Einstellungen.
// Jeder Nutzer hat einen zufälligen Sync-Code. Gespeichert wird nur unter dem SHA-256-Hash des Codes.
import { getStore } from "@netlify/blobs";

const H = { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" };
const out = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: H });

export async function handle(req, store) {
  const url = new URL(req.url);
  if (req.method === "GET" && url.searchParams.has("ping")) return out({ ok: true, service: "streckenwetter-sync", v: 1 });
  const code = (req.headers.get("x-sync-code") || "").trim().toUpperCase();
  if (!/^SW(-[A-Z0-9]{4}){5}$/.test(code)) return out({ error: "code" }, 400);
  const dig = await crypto.subtle.digest("SHA-256", new TextEncoder().encode("streckenwetter-sync:" + code));
  const key = [...new Uint8Array(dig)].map(b => b.toString(16).padStart(2, "0")).join("");
  if (req.method === "GET") {
    const d = await store.get(key, { type: "json" });
    return d ? out(d) : out({ error: "notfound" }, 404);
  }
  if (req.method === "PUT") {
    const t = await req.text();
    if (t.length > 200000) return out({ error: "toolarge" }, 413);
    let d; try { d = JSON.parse(t) } catch (e) { return out({ error: "json" }, 400) }
    if (!d || typeof d !== "object" || Array.isArray(d)) return out({ error: "json" }, 400);
    d.ts = Number(d.ts) || Date.now();
    await store.setJSON(key, d);
    return out({ ok: true, ts: d.ts });
  }
  if (req.method === "DELETE") { await store.delete(key); return out({ ok: true }) }
  return out({ error: "method" }, 405);
}

export default async (req) => {
  try { return await handle(req, getStore({ name: "sync", consistency: "strong" })) }
  catch (e) { return out({ error: "server", detail: String(e && e.message || e) }, 500) }
};

export const config = { path: "/api/sync" };
