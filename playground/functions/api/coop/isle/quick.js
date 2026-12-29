// 에잇섬 빠른 입장 (BK 12/15). GET /api/coop/isle/quick?s=1~5 → {code} (시작 안 한 방 중 가장 많이 찬 방, 없으면 null → 화면이 새 방을 만듦)
const json = (o, s) => new Response(JSON.stringify(o), { status: s, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } });
export async function onRequestGet({ request, env }) {
  if (!env.COOP) return json({ error: "off" }, 503);
  const s = +new URL(request.url).searchParams.get("s") || 0;
  if (!(s >= 1 && s <= 5)) return json({ error: "server" }, 400);
  try {
    const r = await env.COOP.get(env.COOP.idFromName("isle-dir")).fetch("https://room/dir/quick?s=" + s);
    return json(await r.json(), 200);
  } catch { return json({ error: "busy" }, 503); }
}
