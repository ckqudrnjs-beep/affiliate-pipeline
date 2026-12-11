"""5락실 게임 쇼츠: 봇 녹화 → Remotion 연출층 → FFmpeg 마무리 (2026-12-11 BK '6개 사용하고 만들어줘요').

쓰는 오픈소스(라이선스·고정 버전은 tools/video-oss/lock.json, 규칙은 docs/VIDEO_OSS.md):
- Remotion 4 (1인 무료 라이선스) + remotion-dev/skills: 화면 합성·렌더
- bang-motion: 첫 2초 훅 글자 움직임(글자마다 올라오며 선명해짐, 한 단어 형광펜)
- herk-edit-kit: 자막 규칙(1~3단어, 같은 상자, 바로 교체), '모든 장면은 움직인다', 부드러운 탭 소리
- video-shotcraft: crash-zoom-punch(고비마다 확 당김)
- FFmpeg: 녹화 프레임 → mp4, 효과음·BGM 섞기, 소리 크기 맞추기(-14 LUFS), 빠른 시작
- claude-animated-shorts: 이 형식엔 안 씀(캐릭터 스토리 쇼츠용, .claude/skills/animated-shorts)

숫자는 녹화 진행 기록(info.json timeline)에 있는 실제 값만 자막에 쓴다.
사용: python tools/video-oss/raksil_hook.py <녹화폴더> <출력.mp4> [--bgm 파일]
녹화: REC_MODE=voice node scripts/game_rec.js http://localhost:8765 tower <녹화폴더> 13
"""
from __future__ import annotations

import argparse
import json
import math
import pathlib
import random
import shutil
import struct
import subprocess
import wave

HERE = pathlib.Path(__file__).resolve().parent
REPO = HERE.parent.parent
RM = HERE / "remotion"
SR = 44100
FPS = 30

# 게임별: 연속 기록 키, 훅 문구, 강조 단어, 자막 단위
GAMES = {
    "tower": {
        "streak": "combo",
        "count": "floors",
        "hook": [{"text": "봇은 퍼펙트", "size": 104}, {"text": "몇 번까지 갈까?", "hl": "몇 번", "size": 120}],
        "unit": "연속",
        # 게임 화면이 이미 'PERFECT ×N' 을 보여 주므로 자막은 숫자를 되풀이하지 않고 마음 상태를 말한다(재미 먼저 12/11)
        "talk": ["시작은 쉽지", "아직 침착", "슬슬 손에 땀", "어디까지 가?", "계속 간다"],
        "focusY": 0.42,
    },
}


def beats_from(timeline: list[dict], cfg: dict, secs: float) -> tuple[list[dict], list[float], float | None]:
    """연속 기록이 오르는 고비(3·6·9…)와 끊기는 순간을 찾아 자막·카메라 시각을 만든다."""
    key, unit = cfg["streak"], cfg["unit"]
    beats: list[dict] = []
    punches: list[float] = []
    miss = None
    best = 0
    prev = 0
    for row in timeline:
        t = row["f"] / FPS
        v = int(row.get(key) or 0)
        if v > prev and v >= 3 and v % 3 == 0 and miss is None:
            talk = cfg.get("talk") or []
            k = v // 3 - 1
            beats.append({"t": round(t, 2), "text": talk[k] if k < len(talk) else f"{v}{unit}"})
            punches.append(round(t, 2))
        if v < prev and miss is None and prev >= 3:
            miss = round(t, 2)
            best = prev
        prev = v
    if miss is not None:
        # 끊기기 직전 최고 기록을 한 번 더(이미 3의 배수로 나왔으면 생략)
        if best % 3:
            punches.append(round(miss - 0.5, 2))
        beats.append({"t": miss, "text": "아…", "soft": True})
        beats.append({"t": round(miss + 0.7, 2), "text": f"{best}{unit}에서 끝"})
    beats = [b for b in beats if b["t"] > 2.3 and b["t"] < secs - 0.5]  # 훅과 겹치지 않게
    punches = [p for p in punches if p > 2.3]
    return beats, punches, miss


def floor_times(timeline: list[dict], cfg: dict) -> list[tuple[float, int]]:
    out, prev = [], 0
    for row in timeline:
        v = int(row.get(cfg["count"]) or 0)
        if v > prev:
            out.append((row["f"] / FPS, int(row.get(cfg["streak"]) or 0)))
        prev = v
    return out


def sfx_track(secs: float, taps: list[tuple[float, int]], miss: float | None, path: pathlib.Path) -> None:
    """herk 소리 규칙: 레이저·뿅 대신 부드러운 탭. 연속이 길수록 반음씩 높게. 끊기면 낮은 '툭'."""
    n = int(secs * SR)
    a = [0.0] * n
    rnd = random.Random(7)
    for t, combo in taps:
        f0 = 660 * (2 ** (min(combo, 14) / 12))
        s = int(t * SR)
        for i in range(int(0.09 * SR)):
            if s + i >= n:
                break
            x = i / SR
            env = math.exp(-x * 55) * min(1, x * 900)
            a[s + i] += 0.22 * env * (math.sin(2 * math.pi * f0 * x) + 0.35 * math.sin(2 * math.pi * f0 * 2.01 * x))
    if miss is not None:
        s = int(miss * SR)
        for i in range(int(0.32 * SR)):
            if s + i >= n:
                break
            x = i / SR
            f = 120 - 70 * min(1, x / 0.25)
            env = math.exp(-x * 11) * min(1, x * 600)
            a[s + i] += 0.5 * env * math.sin(2 * math.pi * f * x) + 0.06 * env * (rnd.random() * 2 - 1)
    with wave.open(str(path), "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(b"".join(struct.pack("<h", int(max(-1, min(1, v)) * 32000)) for v in a))


def browser_flag() -> list[str]:
    """Remotion 은 렌더용 브라우저를 remotion.media 에서 받는다. 그 주소가 막힌 곳(이 작업 컨테이너 등)에서는
    RAKSIL_BROWSER(없으면 미리 깔린 Playwright headless shell)를 쓴다. GitHub Actions 에선 기본 다운로드."""
    import os
    b = os.environ.get("RAKSIL_BROWSER") or "/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell"
    return [f"--browser-executable={b}"] if pathlib.Path(b).exists() else []


def run(cmd: list[str], cwd: pathlib.Path | None = None) -> None:
    subprocess.run(cmd, cwd=cwd, check=True)


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("rec")
    ap.add_argument("out")
    ap.add_argument("--bgm", default=str(REPO / "media/bgm/raksil/highscore-party.mp3"))
    ap.add_argument("--bgm-start", type=float, default=0.0)
    args = ap.parse_args()
    rec = pathlib.Path(args.rec).resolve()
    out = pathlib.Path(args.out).resolve()
    info = json.loads((rec / "info.json").read_text(encoding="utf-8"))
    slug = info["slug"]
    cfg = GAMES[slug]
    frames = int(info["frames"])
    secs = frames / FPS

    # 1) 녹화 프레임 → mp4 (Remotion public 에)
    pub = RM / "public"
    (pub / "rec").mkdir(parents=True, exist_ok=True)
    (pub / "fonts").mkdir(parents=True, exist_ok=True)
    vid = pub / "rec" / f"{slug}.mp4"
    run(["ffmpeg", "-v", "error", "-y", "-framerate", str(FPS), "-i", str(rec / "f%05d.jpg"),
         "-vf", "scale=1080:1920:flags=lanczos", "-c:v", "libx264", "-crf", "14", "-pix_fmt", "yuv420p", str(vid)])
    woff = RM / "node_modules/pretendard/dist/web/static/woff2"
    for f in ("Pretendard-SemiBold.woff2", "Pretendard-ExtraBold.woff2"):
        shutil.copy(woff / f, pub / "fonts" / f)
    shutil.copy(REPO / "config/fonts/GowunBatang-Bold.ttf", pub / "fonts/GowunBatang-Bold.ttf")

    # 2) 진행 기록 → 자막·카메라
    beats, punches, miss = beats_from(info["timeline"], cfg, secs)
    props = {
        "video": f"rec/{slug}.mp4",
        "durationInFrames": frames,
        "hook": cfg["hook"],
        "hookUntil": 2.2,
        "beats": beats,
        "punches": punches,
        "miss": miss,
        "focusY": cfg["focusY"],
        "capY": 330,
        "hookY": 430,
        "accent": "#ffd640",
        "loopFrames": 12,
    }
    work = RM / "out"
    work.mkdir(exist_ok=True)
    (work / f"{slug}.props.json").write_text(json.dumps(props, ensure_ascii=False, indent=1), encoding="utf-8")

    # 3) Remotion 렌더 (무음 영상)
    silent = work / f"{slug}.silent.mp4"
    run(["npx", "remotion", "render", "src/index.ts", "RaksilHook", str(silent),
         f"--props={work / f'{slug}.props.json'}", "--license-key=free-license",
         "--codec=h264", "--crf=16", "--log=warn", *browser_flag()], cwd=RM)

    # 4) FFmpeg: 효과음 + BGM(앞뒤 짧게 페이드 → 루프 이음 매끄럽게) → -14 LUFS
    sfx = work / f"{slug}.sfx.wav"
    sfx_track(secs, floor_times(info["timeline"], cfg), miss, sfx)
    fade_out = max(0.0, secs - 0.35)
    flt = (f"[1:a]atrim={args.bgm_start}:{args.bgm_start + secs},asetpts=PTS-STARTPTS,volume=0.55,"
           f"afade=t=in:d=0.12,afade=t=out:st={fade_out}:d=0.35[m];"
           f"[2:a]aformat=channel_layouts=stereo[s];"
           f"[m][s]amix=inputs=2:normalize=0,loudnorm=I=-14:TP=-1.5:LRA=9,aresample={SR}[a]")
    out.parent.mkdir(parents=True, exist_ok=True)
    run(["ffmpeg", "-v", "error", "-y", "-i", str(silent), "-i", args.bgm, "-i", str(sfx),
         "-filter_complex", flt, "-map", "0:v", "-map", "[a]", "-c:v", "copy", "-c:a", "aac", "-b:a", "192k",
         "-t", f"{secs:.3f}", "-movflags", "+faststart", str(out)])
    print(json.dumps({"out": str(out), "secs": round(secs, 2), "beats": beats, "miss": miss}, ensure_ascii=False))


if __name__ == "__main__":
    main()
