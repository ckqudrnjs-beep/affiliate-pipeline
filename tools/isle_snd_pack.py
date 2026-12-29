#!/usr/bin/env python3
"""에잇섬 녹음 소리 한 파일 묶기(12/27 BK '유치한 소리는 모두 바꿔 줘').

아래 레시피(이름 → 변주 → 겹칠 조각들)를 원본 녹음에서 잘라 playground/static/duel-app/sfx/foley.mp3 로 잇고,
audio.js 의 `const FOL_T = {...};` 한 줄(이름마다 [시작 초, 길이, 맞춤 크기])을 함께 고쳐 쓴다.
맞춤 크기 = 그 값을 곱하면 모든 조각이 귀에 같은 크기(-20dB)로 들린다. 그래서 게임 안의 크기 값은 조각이 바뀌어도 그대로 쓴다. 원본은 모두 CC0(출처 표 = sfx/CREDITS.md).
원본 자리 = SND_SRC 환경 변수(기본: 프로젝트 파일 5raksil-island/소리-원본-1227). numpy 와 ffmpeg 가 필요하다.

  python3 tools/isle_snd_pack.py          묶어서 mp3 와 표를 새로 쓴다(그 뒤 audio.js 의 foley.mp3?v= 숫자를 올린다)
  python3 tools/isle_snd_pack.py --check  표의 이름·조각 수가 레시피와 같은지만 본다(원본 없이도 됨)

조각 = (파일, 시작 초, 끝 초, 크기, 빠르기, 붙일 시각, 아래 거르기 Hz, 위 거르기 Hz). 뒤쪽 값은 빼도 된다.
mp3 맨 앞 0.05초에 '딱' 표시를 넣는다: 브라우저마다 다른 mp3 앞 빈칸을 게임이 그 표시로 맞춘다."""
import json
import os
import re
import subprocess
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
APP = os.path.join(ROOT, "playground/static/duel-app")
SRC = os.environ.get("SND_SRC", "/mnt/project-files/5raksil-island/소리-원본-1227")
SR = 44100
MARK, HEAD, GAP = 0.05, 0.14, 0.032

O = "oga/"
K, B, V = O + "x/ken/OGG/", O + "x/brk/bfh1_", O + "x/s100/sfx100v2_"
P, M, G = O + "x/pun/qubodupPunch/qubodupPunch", O + "x/imp/qubodupImpact/qubodupImpact", O + "sg/ShotgunSounds/"
Q = O + "x/qdr/qubodup-Door"
E3, AR, GR, HG = O + "equipment_clicks3.wav", O + "assaultriflereload1_0.wav", O + "gunreload1.wav", O + "reload.wav"


def fs(i):
    return "fsd/%d.wav" % i


R = {
    'hit':[[(fs(405705),.015,.12,1),(fs(395357),.150,.29,.55,1,0,200)],[(fs(405705),.015,.12,1,1.08),(fs(395356),.085,.22,.6,1,0,200)],[(fs(405705),.015,.12,1,.94),(fs(395357),.165,.29,.5,1.13,0,200)],[(fs(405705),.015,.12,.95,1.02),(fs(395356),.100,.24,.55,.9,0,200)]],  # 몸에 맞음
    'head':[[(O+'thud3.wav',0,.2,1,1.12),(P+'03.flac',0,.1,.45)],[(O+'thud2.wav',0,.22,1,1.2),(P+'02.flac',0,.1,.4)],[(O+'thud3.wav',0,.2,1,1.25),(P+'02.flac',0,.09,.4,1.1)]],  # 머리(철모)에 맞음
    'armor':[[(P+'02.flac',0,.14,1)],[(P+'03.flac',0,.14,1)],[(B+'metal_hit_02.ogg',0,.14,1,1.1)]],  # 조끼에 맞음
    'break':[[(B+'breaking_02.ogg',0,.3,1),(P+'02.flac',0,.12,.7),(K+'beltHandle1.ogg',0,.25,.5,1,.13),(K+'clothBelt2.ogg',.26,.55,.35,1,.2)]],  # 조끼 깨짐
    'fall':[[(fs(405705),.01,.2,1,.8),(K+'cloth3.ogg',.05,.36,.42),(K+'dropLeather.ogg',.05,.36,.45,.9,.06),(fs(405705),.01,.15,.4,.9,.2)],[(fs(405705),.01,.2,1,.86),(K+'cloth2.ogg',.08,.4,.42),(K+'dropLeather.ogg',.12,.36,.5,.82,.05),(fs(395356),.08,.3,.3,.7,.17)]],  # 쓰러짐
    'stone':[[(fs(273117),8.64,8.84,1)],[(fs(273117),6.54,6.74,1)],[(fs(273117),3.188,3.388,1)],[(fs(273117),6.969,7.169,1)],[(fs(273117),17.051,17.251,1)]],  # 군화 발소리: 돌
    'soft':[[(fs(278930),18.229,18.469,1)],[(fs(278930),6.879,7.119,1)],[(fs(278930),0.893,1.133,1)],[(fs(278930),15.45,15.69,1)],[(fs(278930),3.268,3.508,1)]],  # 흙·풀·모래
    'wood':[[(fs(273409),16.213,16.433,1)],[(fs(273409),6.036,6.256,1)],[(fs(273409),1.666,1.886,1)],[(fs(273409),2.065,2.285,1)],[(fs(273409),13.32,13.54,1)]],  # 나무 마루
    'wet':[[(fs(404472),3.572,3.992,1)],[(fs(404472),5.208,5.628,1)],[(fs(404472),4.669,5.089,1)],[(fs(404472),1.312,1.732,1)]],  # 얕은 물
    'land':[[(fs(422751),.04,.3,1),(fs(405705),.01,.15,.8,.8,.05)],[(fs(422751),.06,.3,1,.9),(fs(405705),.01,.15,.8,.9,.03)]],  # 착지
    'brass':[[(fs(337233),0,.2,1,1,0,400,5000)],[(fs(337233),1.372,1.59,1,1,0,400,5000)],[(fs(337233),16.672,16.88,1,1,0,400,5000)],[(fs(337233),21.396,21.6,1,1,0,400,5000)]],  # 탄피 한 개(딱딱한 바닥)
    'magout':[[(AR,.1,.4,1)],[(O+'clipload2.wav',.03,.2,1)]],  # 탄창 빼기
    'magin':[[(HG,.55,.79,1)],[(AR,1.01,1.17,1)]],  # 탄창 끼우기
    'bolt':[[(AR,1.19,1.5,1)],[(GR,1.24,1.52,1)]],  # 노리쇠
    'slide':[[(HG,1.02,1.4,1)]],  # 권총 슬라이드
    'bopen':[[(E3,3.27,3.45,1)]],  # 노리쇠 열림
    'shell':[[(G+'First Shell.mp3',.50,.93,1)],[(G+'4 Shell Reload.mp3',1.58,1.86,1)],[(G+'Subsequent Shells.mp3',.90,1.24,1)]],  # 산탄 한 발 넣기
    'pump':[[(O+'shotguncock_0.wav',.03,.42,1)],[(G+'Rack.mp3',.60,1.1,1)]],  # 펌프
    'cylo':[[(K+'metalLatch.ogg',.04,.2,1,.9)]],  # 회전탄창 열기
    'cylc':[[(E3,.2,.36,1)]],  # 회전탄창 닫기
    'pour':[[(fs(337236),11.314,11.80,1,1,0,300,5500)]],  # 탄피 쏟기
    'rounds':[[(E3,2.18,2.42,1)]],  # 탄 눌러 넣기
    'pin':[[(K+'metalClick.ogg',0,.2,1),(K+'metalLatch.ogg',0,.25,.8,1,.06),(K+'handleSmallLeather2.ogg',0,.3,.3)]],  # 안전핀
    'lever':[[(fs(259553),.415,.75,1,1,0,300,8000)]],  # 손잡이 튕김
    'wrap':[[(K+'handleSmallLeather2.ogg',0,.4,1)],[(K+'handleSmallLeather.ogg',0,.35,1),(K+'cloth3.ogg',.05,.32,.6)],[(K+'handleSmallLeather2.ogg',0,.4,1,.88),(K+'cloth4.ogg',0,.35,.5)]],  # 붕대 감기
    'rip':[[(fs(389465),.90,1.2,1),(K+'cloth3.ogg',.05,.25,.6,1,.2)]],  # 붕대 뜯기
    'zip':[[(fs(388477),.33,.68,1,1.15)]],  # 구급 주머니 지퍼
    'gear':[[(fs(396429),.36,.62,1),(K+'beltHandle1.ogg',0,.25,.25,1,.05)],[(K+'dropLeather.ogg',.04,.34,1)],[(K+'handleSmallLeather.ogg',.06,.3,1),(K+'clothBelt.ogg',.05,.4,.4)]],  # 장비 만지는 소리
    'vest':[[(fs(396429),.36,1.0,1)]],  # 조끼 입기
    'ammo':[[(fs(390152),.3,.62,1)],[(fs(416286),.42,.72,1)]],  # 탄 주머니 뒤지기
    'dry':[[(E3,7.982,8.072,1,1,0,0,7000)]],  # 빈 총 방아쇠
    'click':[[(E3,5.088,5.178,1)],[(E3,2.275,2.365,1)]],  # 쇠 딸깍
    'horn':[[(fs(420716),.04,2.7,1,1,0,60,2600)]],  # 뱃고동(밀물 경고)
    'drum':[[(fs(373935),0,.9,1)],[(fs(373919),0,1.1,1)]],  # 북
    'nstone':[[(B+'metal_hit_03.ogg',0,.3,1)],[(B+'metal_falling_05.ogg',0,.3,1)],[(B+'metal_falling_03.ogg',0,.3,1)]],  # 투척물이 돌에
    'nwood':[[(V+'wood_hit_02.ogg',0,.2,1)],[(B+'misc_03.ogg',0,.18,1)]],  # 나무에
    'pop':[[(B+'metal_hit_04.ogg',0,.2,1,.9),(fs(405705),.01,.12,.8,1.1)]],  # 연막탄 뚜껑
    'whit':[[(V+'wood_hit_01.ogg',0,.25,1)],[(V+'wood_hit_03.ogg',0,.25,1)]],  # 노로 때림
    'splash':[[(O+'splash2_0.wav',.66,1.05,1)],[(O+'splash1_0.wav',.54,1.15,1)]],  # 물에 떨어짐
    'sand':[[(fs(395356),.05,.33,1),(fs(405705),.01,.12,.5,.8,.03)],[(fs(395357),.13,.30,1),(fs(405705),.01,.12,.5,.85,.02)]],  # 모래에 떨어짐
    'anw':[[(V+'wood_03.ogg',.14,.32,1)],[(V+'misc_14.ogg',.02,.14,1),(V+'wood_03.ogg',.14,.32,.5,1.1,.004)]],  # 화살이 나무에
    'ang':[[(V+'wood_02.ogg',0,.14,1,1,0,0,3500),(fs(395356),.08,.3,.5)]],  # 땅에
    'anm':[[(V+'misc_01.ogg',0,.12,1),(B+'metal_hit_02.ogg',0,.2,.4,1.3)]],  # 쇠에
    'aout':[[(V+'misc_06.ogg',.07,.36,1)]],  # 화살 뽑기
    'creak':[[(V+'misc_24.ogg',.12,.36,1)]],  # 활대 삐걱
    'plate':[[(B+'metal_hit_02.ogg',0,.3,1),(M+'Metal.flac',0,.3,.8)],[(B+'metal_falling_02.ogg',.01,.4,1),(B+'metal_hit_02.ogg',0,.2,.7,1.1)]],  # 사격장 쇠판
    'jar':[[(B+'rock_breaking_01.ogg',.01,.25,1),(V+'glass_06.ogg',.02,.4,.8,.8,0,0,5200)],[(B+'rock_breaking_01.ogg',.01,.25,1,.88),(V+'glass_06.ogg',.02,.4,.8,.72,.01,0,5000)]],  # 장독 깨짐
    'buoy':[[(V+'metal_hit_01.ogg',.02,.4,1),(fs(164219),.14,.35,.7)]],  # 부표
    'door':[[(K+'doorClose_4.ogg',.05,.42,1)]],  # 차 문
    'dopen':[[(Q+'Open01.flac',0,.42,1,.96)],[(Q+'Open05.flac',0,.4,1,.94)],[(K+'doorOpen_1.ogg',.04,.4,1)]],  # 나무 문 여는 소리
    'dcreak':[[(K+'creak2.ogg',.02,.5,1,.86,0,0,4200)],[(K+'creak1.ogg',.12,.5,1,.82,0,0,4200)]],  # 살살 열 때 돌쩌귀
    'dshut':[[(Q+'Close07.flac',.02,.44,1,.96)],[(Q+'Close02.flac',0,.3,1)],[(Q+'Close09.flac',.1,.44,1,.97)]],  # 닫힘
    'dslam':[[(B+'wood_hit_02.ogg',0,.26,1,.8),(Q+'Close04.flac',0,.34,.9,.92,.01)],[(B+'wood_hit_03.ogg',0,.3,1,.78),(Q+'Close04.flac',0,.34,.9,1.02,.01)]],  # 뛰어들며 벌컥
    'dbrk':[[(B+'wood_breaking_03.ogg',0,.4,1,.8,0,0,9000),(B+'wood_hit_03.ogg',0,.3,.8,.75),(B+'wood_falling_01.ogg',.05,.4,.5,.9,.2)],[(B+'wood_breaking_04.ogg',0,.32,1,.78,0,0,9000),(B+'wood_hit_01.ogg',0,.25,.8,.75),(B+'wood_falling_02.ogg',0,.4,.5,.85,.24)]],  # 문이 부서짐
    'sb0':[[(E3,.2,.32,1,.9)]],  # 저격총 노리쇠: 젖힘
    'sb1':[[(E3,3.27,3.47,1)]],  # 당김
    'sb2':[[(E3,13.12,13.42,1)]],  # 밀어 넣음
    'sb3':[[(E3,2.78,2.98,1)]],  # 눌러 잠금
}

_c = {}


def src(p):
    import numpy as np
    if p not in _c:
        q = os.path.join(SRC, p)
        r = subprocess.run(["ffmpeg", "-v", "error", "-i", q, "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True)
        _c[p] = np.frombuffer(r.stdout, np.float32).astype(np.float64)
        if not len(_c[p]):
            raise SystemExit("없는 소리: " + q)
    return _c[p]


def filt(x, hp, lp):
    import numpy as np
    n = len(x) + 4096
    X = np.fft.rfft(x, n)
    f = np.fft.rfftfreq(n, 1 / SR)
    if hp:
        X *= 1 / np.sqrt(1 + (hp / np.maximum(f, 1e-3)) ** 6)
    if lp:
        X *= 1 / np.sqrt(1 + (f / lp) ** 6)
    return np.fft.irfft(X, n)[:len(x)]


def piece(L):
    import numpy as np
    p, a, b, g, rate, at, hp, lp = (list(L) + [None] * 8)[:8]
    g = 1 if g is None else g
    rate = rate or 1
    x = filt(np.concatenate([src(p)[int(a * SR):int(b * SR)], np.zeros(200)]), hp or 45, lp)
    if rate != 1:
        n = int(len(x) / rate)
        x = np.interp(np.arange(n) * rate, np.arange(len(x)), x)
    fi, fo = int(0.0015 * SR), min(len(x) // 3, int(0.03 * SR))
    x[:fi] *= np.linspace(0, 1, fi)
    x[-fo:] *= np.linspace(1, 0, fo) ** 1.5
    return x / (np.abs(x).max() + 1e-9) * g, int((at or 0) * SR)


def variant(Ls):
    """겹칠 조각들을 더해 꼭대기 0.89 로 맞춘 한 변주"""
    import numpy as np
    P_ = [piece(L) for L in Ls]
    y = np.zeros(max(len(x) + o for x, o in P_))
    for x, o in P_:
        y[o:o + len(x)] += x
    e = np.abs(y)
    k = np.nonzero(e > e.max() * 0.004)[0]
    y = y[:min(len(y), k[-1] + 200)]
    fo = min(len(y) // 4, 300)
    y[-fo:] *= np.linspace(1, 0, fo)
    return y / (np.abs(y).max() + 1e-9) * 0.89


def loud(y):
    """귀에 들리는 크기: 낮은 소리를 덜고 높은 소리를 조금 더한 뒤 가장 큰 40ms 의 크기(dB)"""
    import numpy as np
    y = np.concatenate([y, np.zeros(int(0.05 * SR))])
    X = np.fft.rfft(y)
    f = np.fft.rfftfreq(len(y), 1 / SR)
    X *= 1 / np.sqrt(1 + (90 / np.maximum(f, 1e-3)) ** 4) * (1 + 0.58 * np.clip((f - 1500) / 1500, 0, 1))
    y = np.fft.irfft(X, len(y))
    n = int(0.04 * SR)
    c = np.cumsum(np.concatenate([[0], y * y]))
    return 10 * np.log10(((c[n:] - c[:-n]) / n).max() + 1e-12)


def build(out_mp3, rate=32000):
    import wave
    import numpy as np
    head = np.zeros(int(HEAD * SR))
    m = int(MARK * SR)
    head[m:m + 30] = 0.95 * np.sin(np.pi * np.arange(30) / 30)
    buf, T, pos = [head], {}, len(head)
    for name, vs in R.items():
        T[name] = []
        for v in vs:
            y = variant(v)
            T[name].append([round(pos / SR, 4), round(len(y) / SR, 3), round(10 ** ((-20 - loud(y)) / 20), 2)])
            buf += [y, np.zeros(int(GAP * SR))]
            pos += len(y) + int(GAP * SR)
    x = np.concatenate(buf)
    w = out_mp3[:-4] + ".tmp.wav"
    with wave.open(w, "wb") as f:
        f.setnchannels(1)
        f.setsampwidth(2)
        f.setframerate(SR)
        f.writeframes((np.clip(x, -1, 1) * 32767).astype(np.int16).tobytes())
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", w, "-ar", str(rate), "-c:a", "libmp3lame", "-q:a", "5", "-map_metadata", "-1", out_mp3], check=True)
    os.remove(w)
    return T, len(x) / SR


LINE = re.compile(r"  const FOL_T = (\{.*?\});")


def table():
    s = open(os.path.join(APP, "audio.js"), encoding="utf-8").read()
    m = LINE.search(s)
    return s, m, json.loads(m.group(1)) if m else {}


def main():
    s, m, T0 = table()
    if "--check" in sys.argv:
        bad = [k for k in R if len(T0.get(k, [])) != len(R[k])] + [k for k in T0 if k not in R]
        print("어긋난 이름:", bad if bad else "없음", "·", len(T0), "가지", sum(map(len, T0.values())), "조각")
        sys.exit(1 if bad else 0)
    out = os.path.join(APP, "sfx/foley.mp3")
    T, sec = build(out)
    if not m:
        raise SystemExit("audio.js 에 FOL_T 줄이 없음")
    line = "  const FOL_T = " + json.dumps(T, separators=(",", ":")) + ";"
    open(os.path.join(APP, "audio.js"), "w", encoding="utf-8").write(s[:m.start()] + line + s[m.end():])
    print("%d가지 %d조각 %.1f초 %d KB" % (len(T), sum(map(len, T.values())), sec, os.path.getsize(out) // 1024))


if __name__ == "__main__":
    main()
