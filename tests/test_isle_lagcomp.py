"""12/27 같이 하기 맞음 판정을 '쏜 사람 화면 기준'으로(되감기).

BK '테스터가 휴대폰 자동사격이 좋지 않다고 한다, 움직임이 빨라서 그런가': 손님 화면의 상대는 0.25~0.4초 전 자리에 그려지는데
방장은 지금 자리로만 판정해, 보이는 몸을 정확히 겨눠도 달리는 사람은 못 맞혔다(두 기기 시험: 옆걸음 4% · 달리기 1%).
방장이 사람·탈것 자리를 적어 두었다가, 손님이 쏜 총알·화살·주먹은 그 손님이 보던 시각의 자리로 잠깐 되돌려 맞았는지만 본다.
"""
import json
import re
import shutil
import subprocess
import unittest
from pathlib import Path

D = Path(__file__).resolve().parents[1] / "playground/static/duel-app"
SIM = (D / "island-sim.js").read_text(encoding="utf-8")
NET = (D / "island-net.js").read_text(encoding="utf-8")
JS = r"""
globalThis.window = globalThis; require(process.argv[1] + "/island-sim.js"); const S = globalThis.ISLE_SIM, out = {};
const DT = 1 / 60, XT = -26, SPD = 5;
// 옥상 결투장의 트인 줄: 0번(쏘는 사람 = 손님)은 (x0, 0), 1번(과녁)은 x = XT 줄에서 z 쪽으로 초속 5m 로 걸어감. 판은 방장이 계산(st._lagOn)
function mk(w = "pistol", lagOn = true, x0 = -16) {
  const st = S.createMatch(7, { mode: "duel1", dmap: "roof" }), a = st.fighters[0], b = st.fighters[1];
  a.isBot = b.isBot = false; st._lagOn = lagOn; st._x0 = x0;
  for (let i = 0; i < 900 && st.duel.stage !== "fight"; i++) { S.step(st, DT); st.events.length = 0; }
  a.slots = [w === "fist" ? null : { w, tier: 0, mag: S.WEAPONS[w].mag }, null]; a.cur = 0; a.ammo.arrow = 9;
  return [st, a, b];
}
const gy = (st, x, z) => S.groundAt(st.world, x, z, 99);
function tick(st, a, b, zb, o = {}) {
  st.duel.rt = 5; st.over = false; if (o.force) { st.duel.stage = "fight"; st.duel.score = [0, 0]; }
  a.x = st._x0; a.z = 0; a.y = gy(st, a.x, 0); a.vx = a.vz = 0; a.onGround = true; a.fallT = 0; a.hp = 100; a.alive = true; a.downed = false;
  b.x = XT; b.z = zb; b.y = gy(st, XT, zb); b.vx = b.vz = 0; b.onGround = true; b.fallT = 0;
  if (!o.keepHp) { b.hp = 100; b.armor = 0; b.alive = !o.dead; b.downed = false; }
  S.step(st, DT); const ev = st.events.slice(); st.events.length = 0; return ev;
}
const aimAt = (st, a, zt, h = 1.1) => { const dx = XT - st._x0, d = Math.hypot(dx, zt); a.input.yaw = Math.atan2(-dx, -zt); a.input.pitch = Math.atan2(gy(st, XT, zt) + h - (a.y + 1.62), d); };
const hitOf = ev => { const sh = ev.find(e => e.type === "shot"); return sh ? sh.shots.some(s => s.tgt === 1) : null; };
// 1.5초 걸은 뒤 'lag 초 전에 있던 자리'(손님 화면에 보이는 자리)를 겨눠 한 발
function shotAt(lag, useVt, lagOn = true) {
  const [st, a, b] = mk("pistol", lagOn); let z = -5;
  for (let i = 0; i < 90; i++) { z += SPD * DT; a.input.fire = false; tick(st, a, b, z); }
  aimAt(st, a, z - SPD * lag); a._vt = useVt ? st.time - lag : undefined; a.input.fire = true; z += SPD * DT;
  const was = [b.yaw, b.lean, b.crouch, b.downed], ev = tick(st, a, b, z, { keepHp: true });
  // 맞은 자리: 판정은 그때 자리(x·z)에서, 'on' 은 발밑에서 얼마나(그려진 몸에 붙이는 값)
  const sh = ev.find(e => e.type === "shot"), s0 = sh && sh.shots.find(q => q.tgt === 1), hv = ev.find(e => e.type === "hit" && e.tgt === 1);
  const at = s0 && { on: s0.on, off: Math.hypot(s0.x - b.x, s0.z - b.z), same: !!hv && JSON.stringify(hv.on) === JSON.stringify(s0.on) };
  return { hit: hitOf(ev), at, hp: Math.round(b.hp), back: b.x === XT && b.z === z && b.y === gy(st, XT, z) && JSON.stringify(was) === JSON.stringify([b.yaw, b.lean, b.crouch, b.downed]) && (!st._lag || st._lag.on === false) };
}
out.now = shotAt(0, false); out.oldMiss = shotAt(0.3, false); out.rewind = shotAt(0.3, true);
out.edge = shotAt(0.45, true); out.cap = shotAt(0.9, true); out.off = shotAt(0.3, true, false); out.LAG_MAX = S.LAG_MAX;
// 화살: 끝까지 당겼다 놓음. 화살이 닿을 때의 '보이는 자리'(lag 초 전 자리 + 날아가는 동안 간 거리)를 겨눔
function arrow(lag, useVt) {
  const [st, a, b] = mk("bow"); let z = -6;
  for (let i = 0; i < 150; i++) { z += SPD * DT; a.input.fire = true; aimAt(st, a, z); tick(st, a, b, z); }
  const tau = Math.hypot(XT - st._x0, z) / S.ARROW.v; aimAt(st, a, z - SPD * lag + SPD * tau, 1.15); a.input.fire = false;
  let got = false, n = 0;
  for (let i = 0; i < 30; i++) { a._vt = useVt ? st.time - lag : undefined; z += SPD * DT; n += tick(st, a, b, z, { keepHp: true }).filter(e => e.type === "arrow").length; if (b.hp < 100) got = true; }
  return [n, got];
}
out.arrowOld = arrow(0.3, false); out.arrowRewind = arrow(0.3, true);
// 주먹: 2m 앞을 지나간 사람. 지금은 2.5m 밖이지만 0.3초 전에는 바로 앞
function punch(useVt) {
  const [st, a, b] = mk("fist", true, -24); let z = -4, got = false;
  for (let i = 0; i < 66; i++) { z += SPD * DT; a.input.fire = false; tick(st, a, b, z); }
  aimAt(st, a, z - SPD * 0.3); a.input.fire = true; const t0 = st.time - 0.3;
  for (let i = 0; i < 20 && !got; i++) { a._vt = useVt ? t0 : undefined; tick(st, a, b, z, { keepHp: true }); got = b.hp < 100; }
  return got;
}
out.punchOld = punch(false); out.punchRewind = punch(true);
// 그때는 쓰러져 있던 사람(라운드가 바뀌어 다른 곳에 다시 나옴): 되감지 않고 지금 자리로 봄
const respawn = zAim => { const [st, a, b] = mk(); for (let i = 0; i < 60; i++) { a.input.fire = false; tick(st, a, b, -5, { dead: true, force: true }); }
  for (let i = 0; i < 6; i++) tick(st, a, b, 3, { force: true });
  aimAt(st, a, zAim); a._vt = st.time - 0.3; a.input.fire = true; return hitOf(tick(st, a, b, 3, { keepHp: true, force: true })); };
out.respawn = [respawn(3), respawn(-5)];
// 두 기록 사이에 3m 넘게 건너뜀(순간 이동): 사이 자리를 지어내지 않고 지금 자리
const jump = zAim => { const [st, a, b] = mk(); for (let i = 0; i < 60; i++) { a.input.fire = false; tick(st, a, b, -5); }
  tick(st, a, b, 4); aimAt(st, a, zAim); a._vt = st.time - DT * 0.5; a.input.fire = true; return hitOf(tick(st, a, b, 4, { keepHp: true })); };
out.jump = [jump(4), jump(-0.5)];
// 방금 일어선 사람: 0.3초 전에는 앉아 있었음 → 선 머리 높이를 쏘면 빗나가고(되감기), 되감지 않으면 맞음. 판정 뒤에는 다시 선 채
const crouch = useVt => { const [st, a, b] = mk(); for (let i = 0; i < 60; i++) { a.input.fire = false; b.crouch = true; b.input.crouch = true; tick(st, a, b, 0); }
  for (let i = 0; i < 6; i++) { b.crouch = false; b.input.crouch = false; tick(st, a, b, 0); }
  aimAt(st, a, 0, 1.6); a._vt = useVt ? st.time - 0.3 : undefined; a.input.fire = true; return [hitOf(tick(st, a, b, 0, { keepHp: true })), b.crouch]; };
out.crouch = [crouch(true), crouch(false)];
// 기록은 방장 넘기기 백업(snapshotFull)에 안 들어가고, 시각이 뒤로 가면(백업에서 되살림) 처음부터 다시 적음
{ const [st, a, b] = mk(); for (let i = 0; i < 60; i++) tick(st, a, b, 0); a._vt = st.time - 0.2;
  const js = JSON.stringify(S.snapshotFull(st)); out.snap = [js.includes("_lag"), js.includes("_vt"), st._lag.n];
  st.time -= 0.4; tick(st, a, b, 0); out.restart = st._lag.n; }
{ const [st, a, b] = mk("pistol", false); for (let i = 0; i < 30; i++) tick(st, a, b, 0); out.solo = st._lag === undefined; }
// 탈것: 맞으면 피해가 들어가고(자리를 돌려놓은 뒤), 판정 때문에 차가 움직이지 않음(비탈에서 저절로 미끄러지는 만큼만)
{ const st = S.createMatch(5, { mode: "ffa", botsOn: false }), a = st.fighters[0], v = st.vehicles.find(x => x.kind === "jeep"); a.isBot = false; st._lagOn = true; let pos = null;
  for (let k = 0; k < 24 && !pos; k++) { const an = k * Math.PI / 12, x = v.x + Math.sin(an) * 12, z = v.z + Math.cos(an) * 12, y = S.groundAt(st.world, x, z, 99);
    if (Math.abs(y - v.y) > 1.2 || y < 0.6) continue; const dx = v.x - x, dy = v.y + 0.9 - (y + 1.62), dz = v.z - z, d = Math.hypot(dx, dy, dz), r = S.castRay(st, x, y + 1.62, z, dx / d, dy / d, dz / d, 30, 0, true);
    if (r.hit && r.hit.kind === "veh" && r.hit.v === v) pos = [x, y, z]; }
  a.slots = [{ w: "pistol", tier: 0, mag: 12 }, null]; a.cur = 0;
  const put = () => { a.x = pos[0]; a.y = pos[1]; a.z = pos[2]; a.vx = a.vz = 0; a.onGround = true; a.fallT = 0; a.hp = 100; }, at = () => [v.x, v.y, v.z, v.yaw];
  for (let i = 0; i < 40; i++) { put(); a.input.fire = false; S.step(st, DT); st.events.length = 0; }
  const c0 = at(); put(); S.step(st, DT); st.events.length = 0; const drift = at().map((q, i) => q - c0[i]);
  const b4 = at(), hp0 = v.hp; put(); { const dx = v.x - a.x, dy = v.y + 0.9 - (a.y + 1.62), dz = v.z - a.z; a.input.yaw = Math.atan2(-dx, -dz); a.input.pitch = Math.atan2(dy, Math.hypot(dx, dz)); }
  a._vt = st.time - 0.3; a.input.fire = true; S.step(st, DT); const sh = st.events.find(e => e.type === "shot");
  const vh = st.events.find(e => e.type === "vHit"), son = sh && sh.shots[0].on;
  out.veh = { id: sh && sh.shots[0].v === v.id, on3: son && son.length === 3 && Math.hypot(son[0], son[2]) < 3.2 && !!vh && JSON.stringify(vh.on) === JSON.stringify(son), kind: sh && sh.shots[0].kind, dmg: hp0 - v.hp, moved: Math.max(...at().map((q, i) => Math.abs(q - b4[i] - drift[i]))), on: st._lag.on }; }
// 기록이 끊겼다 다시 이어지면(손님이 다 나갔다 다시 들어옴) 옛 자리를 섞지 않게 처음부터
{ const [st, a, b] = mk(); for (let i = 0; i < 40; i++) tick(st, a, b, 0); st._lagOn = false; for (let i = 0; i < 30; i++) tick(st, a, b, 0); st._lagOn = true; tick(st, a, b, 0); out.gap = st._lag.n; }
// 남이 모는 차에 탄 손님: 제 화면에서는 제 자리도 늦게 보임 → 총알도 그때 자리에서 나감. 달리는 지프(초속 10m)에서 멈춰 있는 사람을 화면대로 겨눔
function ride(useVt) {
  const st = S.createMatch(5, { mode: "ffa", botsOn: false }), a = st.fighters[0], d = st.fighters[1], b = st.fighters[2], v = st.vehicles.find(x => x.kind === "jeep"); a.isBot = d.isBot = b.isBot = false; st._lagOn = true;
  const V = 10, N = 40, L = Math.round(0.3 / DT); let best = null; const x0 = v.x, z0 = v.z;
  for (let k = 0; k < 48 && !best; k++) {   // 앞이 트이고 평평한 쪽을 찾음: 움직이는 쪽(an)과 과녁(옆으로 16m)
    const an = k * Math.PI / 24, mx = Math.sin(an), mz = Math.cos(an), tx = x0 + mx * V * N * DT * 0.6 - mz * 16, tz = z0 + mz * V * N * DT * 0.6 + mx * 16, ty = S.groundAt(st.world, tx, tz, 99); let ok = ty > 0.6;
    for (let i = 0; i <= N && ok; i += 4) { const x = x0 + mx * V * i * DT, z = z0 + mz * V * i * DT, y = S.groundAt(st.world, x, z, 99), ey = y + 2.2, dx = tx - x, dy = ty + 1.1 - ey, dz = tz - z, D = Math.hypot(dx, dy, dz);
      if (y < 0.6 || Math.abs(y - v.y) > 1.5 || S.blockedAt && S.blockedAt(st.world, x, z, 1.6)) ok = false; else { const r = S.castRay(st, x + dx / D * 2, ey + dy / D * 2, z + dz / D * 2, dx / D, dy / D, dz / D, D - 3, -1, false); if (r.hit && r.hit.kind !== "veh") ok = false; } }
    if (ok) best = [mx, mz, tx, ty, tz];
  }
  if (!best) return "길 없음";
  const [mx, mz, tx, ty, tz] = best, eyes = [];
  a.slots = [{ w: "pistol", tier: 0, mag: 12 }, null]; a.cur = 0; v.seats = v.seats.map((_, i) => i === 0 ? 1 : i === 1 ? 0 : -1); d.veh = a.veh = v.id; d.seat = 0; a.seat = 1;
  const put = i => { v.x = x0 + mx * V * i * DT; v.z = z0 + mz * V * i * DT; v.y = S.groundAt(st.world, v.x, v.z, 99); v.v = 0; b.x = tx; b.y = ty; b.z = tz; b.vx = b.vz = 0; b.onGround = true; b.hp = 100; b.armor = 0; };
  for (let i = 0; i < N; i++) { put(i); a.input.fire = false; S.step(st, DT); st.events.length = 0; eyes.push([a.x, S.eyeOf(a), a.z]); }
  const [ex, ey, ez] = eyes[N - 1 - L], dx = tx - ex, dz = tz - ez; a.input.yaw = Math.atan2(-dx, -dz); a.input.pitch = Math.atan2(ty + 1.1 - ey, Math.hypot(dx, dz)); a.input.ads = true;
  a._vt = useVt ? st.time - 0.3 : undefined; a.input.fire = true; put(N); S.step(st, DT); const sh = st.events.find(e => e.type === "shot");
  return [!!sh && sh.shots.some(q => q.tgt === 2), !!sh && Math.hypot(sh.ox - a.x, sh.oz - a.z) < 0.4];   // 총구 자리(줄·불빛)는 지금 자리 그대로
}
out.ride = [ride(true), ride(false)];
console.log(JSON.stringify(out));
"""


@unittest.skipUnless(shutil.which("node"), "node 없음")
class LagComp(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        r = subprocess.run(["node", "-e", JS, str(D)], capture_output=True, text=True, timeout=120)
        assert r.returncode == 0, r.stderr[-800:]
        cls.o = json.loads(r.stdout.strip().splitlines()[-1])

    def test_host_and_bots_judge_as_before(self):   # 본 시각이 없는 사람(방장·봇·혼자 하기): 지금 자리로만
        self.assertTrue(self.o["now"]["hit"])
        self.assertFalse(self.o["oldMiss"]["hit"])   # 0.3초 전 자리 = 1.5m 뒤
        self.assertFalse(self.o["off"]["hit"])       # 기록을 안 하는 판은 본 시각이 와도 그대로
        self.assertTrue(self.o["solo"])

    def test_guest_shot_hits_where_the_guest_saw(self):
        self.assertTrue(self.o["rewind"]["hit"])
        self.assertLess(self.o["rewind"]["hp"], 100)   # 피해는 지금의 그 사람에게

    def test_everyone_is_put_back_exactly(self):
        for k in ("now", "oldMiss", "rewind", "edge", "cap"):
            self.assertTrue(self.o[k]["back"], k)

    def test_rewind_is_capped(self):   # 숨은 사람이 한참 뒤에 맞지 않게 0.5초까지만 봐줌
        self.assertEqual(self.o["LAG_MAX"], 0.5)
        self.assertTrue(self.o["edge"]["hit"])
        self.assertFalse(self.o["cap"]["hit"])

    def test_arrows_and_fists_too(self):
        self.assertEqual(self.o["arrowOld"], [1, False])
        self.assertEqual(self.o["arrowRewind"], [1, True])
        self.assertFalse(self.o["punchOld"])
        self.assertTrue(self.o["punchRewind"])

    def test_no_made_up_places(self):
        self.assertEqual(self.o["respawn"], [True, False])   # 그때 쓰러져 있던 사람은 지금 자리
        self.assertEqual(self.o["jump"], [True, False])      # 순간 이동 사이는 지금 자리

    def test_pose_goes_back_too(self):
        self.assertEqual(self.o["crouch"], [[False, False], [True, False]])

    def test_history_stays_out_of_the_handover_backup(self):
        self.assertEqual(self.o["snap"][:2], [False, False])
        self.assertEqual(self.o["snap"][2], 48)
        self.assertEqual(self.o["restart"], 1)

    def test_marks_are_told_from_the_feet(self):   # 자국·피해 숫자를 그려진 몸에 붙일 수 있게 '발밑에서 얼마나'를 같이 보냄
        for k, far in (("now", 0.0), ("rewind", 1.5)):
            at = self.o[k]["at"]
            self.assertLess((at["on"][0] ** 2 + at["on"][2] ** 2) ** 0.5, 0.45, k)
            self.assertTrue(0.3 < at["on"][1] < 1.9, k)
            self.assertAlmostEqual(at["off"], far, delta=0.5, msg=k)   # 판정한 자리는 지금 몸에서 이만큼 떨어져 있음
            self.assertTrue(at["same"], k)
        self.assertTrue(self.o["veh"]["id"])
        self.assertTrue(self.o["veh"]["on3"])

    def test_history_restarts_after_a_gap(self):
        self.assertEqual(self.o["gap"], 1)

    def test_passenger_shoots_from_where_they_saw_themselves(self):
        self.assertEqual(self.o["ride"], [[True, True], [False, True]])

    def test_vehicle_damage_after_putting_back(self):
        v = self.o["veh"]
        self.assertEqual(v["kind"], "veh")
        self.assertGreater(v["dmg"], 5)
        self.assertLess(v["moved"], 1e-9)
        self.assertFalse(v["on"])

    def test_every_judgement_is_wrapped(self):   # 되돌린 채로 남지 않게 총·화살·노·주먹 네 곳 모두 try/finally
        self.assertEqual(len(re.findall(r"(?<!function )lagBack\(st, f, ", SIM)), 4)
        self.assertEqual(len(re.findall(r"finally \{ if \(lagOn\) lagFwd\(st\); \}", SIM)), 4)
        self.assertIn("if (st._lagOn) lagRecord(st);", SIM)

    def test_net_sends_the_seen_time(self):
        self.assertIn("v: viewT > 0 ? Math.round(viewT * 1000) / 1000 : undefined", NET)   # 손님: 지금 화면이 그리는 방장 시각
        self.assertIn('g.vt = typeof o.v === "number" && isFinite(o.v) && o.v > 0 ? o.v : undefined;', NET)   # 방장: 숫자만 받음
        self.assertIn("st._lagOn = guests.size > 0;", NET)   # 손님이 있을 때만 기록
        self.assertIn("f._vt = I ? g.vt : undefined;", NET)
        self.assertEqual(NET.count("snapB = []; viewT = 0;"), 2)   # 판 시작·방장 바뀜에서 비움


if __name__ == "__main__":
    unittest.main()
