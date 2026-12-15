// 에잇섬 서버 1~5 목록 (BK 12/15). GET /api/coop/isle/servers → [{id, humans, cap, rooms:[{code, humans, open}]}]
// 레이드 협동 방과 같은 Worker(raid-coop)의 Room 클래스를 'isle-dir' 이름으로 한 개 써서 모은다(새 바인딩 없음). 5초 엣지 캐시는 _middleware.js.
const json = (o, s) => new Response(JSON.stringify(o), { status: s, headers: { "content-type": "application/json; charset=utf-8", "cache-control": s === 200 ? "public, max-age=5" : "no-store" } });
export async function onRequestGet({ env }) {
  if (!env.COOP) return json({ error: "off", msg: "같이 하기 서버가 아직 연결되지 않았어요." }, 503);
  try {
    const r = await env.COOP.get(env.COOP.idFromName("isle-dir")).fetch("https://room/dir/servers");
    return json(await r.json(), 200);
  } catch { return json({ error: "busy" }, 503); }
}
