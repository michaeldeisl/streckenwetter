// Streckenwetter Advanced – Weiterleitung amtlicher Flugwetter-Meldungen von aviationweather.gov (NOAA, frei nutzbar).
// Der Browser darf dort nicht immer direkt abrufen; diese Funktion holt die Daten und gibt sie mit 3 Minuten Zwischenspeicher weiter.
const SRC = {
  isigmet: "https://aviationweather.gov/api/data/isigmet?format=json",
};

export default async (req) => {
  const t = new URL(req.url).searchParams.get("t");
  const url = SRC[t];
  const H = { "content-type": "application/json; charset=utf-8", "access-control-allow-origin": "*" };
  if (!url) return new Response(JSON.stringify({ error: "unbekannter Typ" }), { status: 400, headers: H });
  try {
    const r = await fetch(url, { headers: { "user-agent": "Streckenwetter-Advanced/1.0 (streckenwetter.netlify.app)" } });
    const body = await r.text();
    return new Response(body, { status: r.ok ? 200 : 502, headers: { ...H, "cache-control": "public, max-age=180" } });
  } catch (e) {
    return new Response(JSON.stringify({ error: String(e) }), { status: 502, headers: H });
  }
};

export const config = { path: "/api/awc" };
