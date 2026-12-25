/*! © 2026 5락실 (5raksil.com). All rights reserved. 무단 복제·수정·재배포·다른 사이트 게시 금지. No copying, modification or redistribution without permission. Terms: https://5raksil.com/terms */
// 쟁반 드리프트: 카트와 배달꾼의 몸짓. k(규칙 상태)와 v(models.js 의 카트)를 받아 뼈를 돌린다.
// 화면 주기가 달라도 같은 움직임이 되게, 따라가기는 1-exp, 출렁임은 풀린 용수철 식으로 계산한다.
import * as THREE from '/duel-app/vendor/three.module.js';
import { REST } from './models.js';

const V3 = THREE.Vector3, clamp = (x, a, b) => (x < a ? a : x > b ? b : x), sm = (x, a, b) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
export const ease = (a, b, rate, dt) => a + (b - a) * (1 - Math.exp(-rate * dt));
// 감쇠 용수철의 정확한 풀이: 목표 g, 고유 진동 w(rad/s), 감쇠 z(<1)
export function spring(s, g, w, z, dt) { if (!(dt > 0)) return s.x; const x = s.x - g, wd = w * Math.sqrt(1 - z * z), e = Math.exp(-z * w * dt), c = Math.cos(wd * dt), n = Math.sin(wd * dt), b = (s.v + z * w * x) / wd; s.x = g + e * (x * c + b * n); s.v = e * (s.v * c - (z * s.v + w * x) * w / wd * n); if (!Number.isFinite(s.x + s.v)) { s.x = g; s.v = 0; } return s.x; }

const v3 = a => new V3(...a), UP = [v3(REST.ER), v3(REST.EL)], LO = [v3(REST.WR), v3(REST.WL)], LA = UP.map(u => u.length()), LB = LO.map(u => u.length()), UN = UP.map(u => u.clone().normalize()), LN = LO.map(u => u.clone().normalize());
const d = new V3(), p = new V3(), el = new V3(), t1 = new V3(), t2 = new V3(), q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion(), tgt = new V3(), qh = new THREE.Quaternion(), eu = new THREE.Euler();
// 두 마디 팔: 손목이 target(가슴 좌표)에 닿게 어깨와 팔꿈치를 돌린다. pole = 팔꿈치가 향할 쪽
function reach(i, up, lo, S, target, pole) {
  d.copy(target).sub(S); let L = d.length(); const a = LA[i], b = LB[i], M = (a + b) * .998; if (L > M) L = M; L = Math.max(L, Math.abs(a - b) + .02); d.normalize(); const c = clamp((a * a + L * L - b * b) / (2 * a * L), -1, 1), h = a * Math.sqrt(1 - c * c); p.copy(pole).addScaledVector(d, -pole.dot(d)).normalize(); el.copy(d).multiplyScalar(a * c).addScaledVector(p, h);
  t1.copy(el).normalize(); q1.setFromUnitVectors(UN[i], t1); t2.copy(d).multiplyScalar(L).sub(el).normalize(); q2.setFromUnitVectors(LN[i], t2); up.quaternion.copy(q1); lo.quaternion.copy(q1).invert().multiply(q2);
}
const PR = new V3(-1, .1, .1), PL = new V3(.75, -.7, -.15), GL = new V3(REST.SL[0] + REST.EL[0] + REST.WL[0], REST.SL[1] + REST.EL[1] + REST.WL[1], REST.SL[2] + REST.EL[2] + REST.WL[2]), BAR = new V3(REST.BAR[0] - REST.T[0], REST.BAR[1] - REST.T[1], REST.BAR[2] - REST.T[2]), GLB = GL.clone().sub(BAR), SRv = v3(REST.SR), SLv = v3(REST.SL), SX = new V3(), ty = new THREE.Quaternion();
const show = (b, o) => b.scale.setScalar(o > .02 ? o : .001);

export function pose(k, v, dt, time, o = {}) {
  const b = v.bones, id = k.id || 0, A = v.an || (v.an = { lean: { x: 0, v: 0 }, nod: { x: 0, v: 0 }, hd: { x: 0, v: 0 }, sq: { x: 0, v: 0 }, sway: { x: 0, v: 0 }, flap: { x: 0, v: 0 }, st: 0, boost: 0, tense: 0, spill: 0, joy: 0, hit: 0, drift: 0, n: k.n, blink: 1.5 + id * .7, wh: 0, look: 0, rank: k.rank, run: 0, gas: 0 }), sp = clamp((k.v || 0) / 25, 0, 1.5), th = k.th || 0, a = clamp(Math.abs(th), 0, 1.15), st = k.st || 0, on = k.boost > 0 && !k.fin;
  if (Math.abs(time - (A.t ?? time)) > 1.5 || time < A.t) { for (const s of [A.lean, A.nod, A.hd, A.sq, A.sway, A.flap]) s.x = s.v = 0; A.spill = A.joy = A.hit = 0; A.n = k.n; A.rank = k.rank; } A.t = time;
  // 사건 읽기: 층이 줄면 쏟은 것, 돌거나 냄비를 쓰면 맞은 것, 순위가 1등이 되면 기쁨
  if (k.n < A.n) { A.spill = 1; A.nod.v += 5; } A.n = k.n; if ((k.spin > 0 || k.pot > 0) && !A.was) { A.hit = 1; A.lean.v += (id % 2 ? 1 : -1) * 6; A.nod.v += 4; } A.was = k.spin > 0 || k.pot > 0; if (dt > 0) { if (k.rank === 1 && A.rank > 1 && k.lap > 0) A.joy = 1; A.rank = k.rank; } if (k.fin) A.joy = Math.max(A.joy, k.rank <= 2 ? 1 : .55);
  A.spill = Math.max(0, A.spill - dt / 1.1); A.joy = Math.max(0, A.joy - dt / 1.6); A.hit = Math.max(0, A.hit - dt / .9); A.st = ease(A.st, st, 14, dt); A.boost = ease(A.boost, on ? 1 : 0, on ? 16 : 5, dt); A.tense = ease(A.tense, sm(a, .5, .92), 10, dt); A.drift = ease(A.drift, k.drift || 0, 9, dt); A.gas = ease(A.gas, k.v > .5 ? 1 : .35, 4, dt); A.run += dt * (6 + sp * 10);

  // 차체: 꺾는 바깥쪽으로 기울고, 속도가 붙으면 앞이 들린다
  const roll = clamp((k.w || 0) * (k.v || 0) * .0046, -.19, .19); v.roll = ease(v.roll, roll, 9, dt); v.pop = Math.max(0, (v.pop || 0) - dt * 2.5); if (v.sq > 0 && dt > 0) { A.sq.v -= v.sq * 22; v.sq = 0; } const sq = clamp(-spring(A.sq, 0, 19, .3, dt), -.16, .26), idle = 1 - Math.min(1, sp * 1.4);
  const rum = Math.sin(time * 47 + id * 2), rm2 = Math.sin(time * 41 + id);
  b.body.rotation.set(clamp((k.pitch || 0) * .34, -.24, .14) - A.boost * .035 + idle * Math.sin(time * 27) * .003, 0, v.roll + rm2 * .0045 * Math.min(1, sp * 2)); b.body.position.y = rum * (.004 + .005 * Math.min(1, sp)) - sq * .3; b.body.scale.set(1 + sq * .3, 1 - sq * .42, 1 + sq * .3);
  v.wheels.forEach((w, i) => { const f = i < 2, ws = f ? (k.drift ? -k.drift * .3 + A.st * .22 : A.st * .42) : 0; w.g.rotation.y = f ? ease(w.g.rotation.y, ws, 18, dt) : 0; w.m.rotation.x += (k.v || 0) * dt / REST.wheel[i][1] * (on && !f ? 1.25 : 1); });
  b.fan.rotation.x += dt * (9 + sp * 26 + A.boost * 22); const shk = (.006 + .012 * A.boost + .004 * sp); b.exh.rotation.set(Math.sin(time * 61 + id) * shk, 0, Math.sin(time * 53) * shk); b.exh.position.y = .5 + Math.sin(time * 71) * shk * .5;
  b.bar.rotation.set(0, A.st * .34 + A.drift * .1, 0);

  // 몸: 탑이 기우는 반대쪽으로 엉덩이를 빼서 균형을 잡는다. 버틸수록 웅크리고 떨린다
  const bal = spring(A.lean, th * .34 - v.roll * .5, 13, .5, dt), nod = spring(A.nod, clamp(-(k.pitch || 0) * .28, -.12, .22) + A.tense * .1 - A.boost * .2 + A.spill * .16, 12, .5, dt), trem = A.tense * Math.sin(time * 58 + id) * .012, br = Math.sin(time * 2.6 + id) * .012 * (1 - sp * .5), joy = Math.sin(Math.min(1, A.joy * 1.3) * Math.PI * .5) * (A.joy > 0 ? 1 : 0), hop = joy * Math.abs(Math.sin(time * 9)) * .05, wob = A.hit * Math.sin(time * 19) * .2;
  b.torso.rotation.set(nod, A.st * -.05 - A.drift * .07, bal + trem + wob); b.torso.position.set(REST.T[0] + clamp(th, -1, 1) * -.055 + trem, REST.T[1] + br * .5 + hop - A.tense * .035, REST.T[2] - A.boost * .05); b.torso.scale.set(1 + A.tense * .03 - hop * .4, 1 + br - A.tense * .05 + hop, 1 + A.tense * .03);
  const hz = spring(A.hd, -th * .2, 11, .45, dt); A.look = ease(A.look, A.st * .34 + A.drift * .16, 8, dt); b.head.rotation.set(-nod * .75 + A.boost * .03, A.look + (k.pot > 0 ? Math.sin(time * 16) * .5 : 0) + (k.spin > 0 ? Math.sin(time * 21) * .25 : 0), hz - bal * .35 - trem - wob * .6);

  // 팔: 오른손은 늘 쟁반 밑, 왼손은 손잡이. 위태로우면 왼손도 떨리고, 1등이 되면 번쩍 든다
  qh.copy(b.head.quaternion); tgt.set(-.47, .425 - A.tense * .012 + trem * 1.2, .05).applyQuaternion(qh); tgt.x += b.head.position.x; tgt.y += b.head.position.y; tgt.z += b.head.position.z; reach(0, b.armR, b.foreR, SRv, tgt, PR);
  ty.setFromEuler(eu.set(0, b.bar.rotation.y, 0)); tgt.copy(GLB).applyQuaternion(ty).add(BAR); tgt.x -= b.torso.position.x - REST.T[0]; tgt.y -= b.torso.position.y - REST.T[1]; tgt.z -= b.torso.position.z - REST.T[2]; tgt.applyQuaternion(q1.copy(b.torso.quaternion).invert()); if (joy > .01) { SX.set(.84 + Math.sin(time * 11) * .09, 1.12 + hop + Math.cos(time * 11) * .03, .2); tgt.lerp(SX, sm(joy, 0, .6)); } if (A.spill > .3) { SX.set(.58, .98 + Math.sin(time * 24) * .05, .3); tgt.lerp(SX, sm(A.spill, .3, .8) * (1 - joy)); } tgt.y += trem; reach(1, b.armL, b.foreL, SLv, tgt, PL);

  // 얼굴: 눈 깜빡임, 버틸 때 이 악물기, 쏟으면 입 벌림, 부스터·1등에는 웃음
  A.blink -= dt; if (A.blink < -.14) A.blink = 1.6 + ((id * 1.7 + time * 3.1) % 2.6); const lid = A.blink < 0 ? Math.abs(Math.sin(clamp(-A.blink / .14, 0, 1) * Math.PI)) : 0, wide = Math.max(A.spill, A.hit), sq2 = Math.max(A.tense * .42 * (1 - wide), joy * .5);
  b.eyes.scale.set(1 + wide * .12, Math.max(.08, (1 - lid * .92) * (1 - sq2) * (1 + wide * .22)), 1); const bw = A.tense * (1 - wide); for (const [n, e] of [['browR', -1], ['browL', 1]]) { b[n].rotation.z = e * (bw * .42 - wide * .3); b[n].position.y = .118 - bw * .028 + wide * .04 + joy * .02; }
  const open = wide > .12 ? .55 + wide * .75 : 0, grit = open ? 0 : sm(A.tense, .35, .6), sml = open || grit > .3 ? 0 : 1, chat = open ? 1 + Math.sin(time * 30) * .08 : 1; const oth = !open && !grit && A.boost > .5 && joy < .2 ? .8 : 0; b.mOpen.scale.set((open || oth) || .001, ((open || oth * .8) * chat) || .001, (open || oth) || .001); show(b.mGrit, grit * (1 + trem * 4)); show(b.mSmile, oth ? 0 : sml * (1 + joy * .45));

  // 늘어진 것들: 머리띠 꼬리와 앞치마 끈은 바람과 회전에 날린다
  const wind = clamp(sp * .75 + A.boost * .5, 0, 1.4), sw = spring(A.sway, clamp((k.w || 0) * -.28, -.6, .6) + bal * -.4, 9, .28, dt), fl = spring(A.flap, wind, 8, .35, dt), fr = 13 + sp * 9, am = .06 + .16 * wind;
  b.tailR.rotation.set(fl * .95 + Math.sin(time * fr) * am, sw * .7 + Math.sin(time * fr * .7 + 1) * am * .6, sw + Math.sin(time * fr * .83) * am * .5); b.tailL.rotation.set(fl * .85 + Math.sin(time * fr * 1.08 + 1.7) * am, sw * .7 + Math.sin(time * fr * .66) * am * .6, sw + Math.sin(time * fr * .9 + 2) * am * .5); b.bow.rotation.set(fl * .32 + Math.sin(time * fr * .9 + .6) * am * .5, sw * .3, sw * .5 + Math.sin(time * fr * .6) * am * .25);

  // 부스터 불꽃
  v.flames.forEach((f, i) => { const s = A.boost; f.m.visible = f.n.visible = s > .03 && !o.noFlame; if (f.m.visible) { if (!i) A.bt = (A.bt || 0) + dt; const big = (k.vB > 35 ? 2.5 : 1.7) * (1 + .4 * Math.max(0, 1 - A.bt / .25)), wd = k.vB > 35 ? 1.45 : 1.2, j = 1 + .12 * Math.sin(time * 67 + i * 2) + .08 * Math.sin(time * 101 + i); f.m.scale.set(wd * (.4 + .6 * s), wd * (.4 + .6 * s), big * s * j); } else A.bt = 0; }); if (v.fm) { v.fm.uniforms.t.value = time; v.fm.uniforms.w.value = Math.min(1, A.boost * 1.4); }
  if (v.pot) v.pot.visible = k.pot > 0; return A;
}
