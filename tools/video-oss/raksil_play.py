"""5락실 롱폼 '후드가 직접 한다' 시험판 (2026-12-11 BK: 캐릭터와 목소리로 오락실 게임을 플레이하는 롱폼, 내일 오전 하나).

실제 봇 녹화(scripts/game_rec.js) + 대본(JSON) → Supertonic 남자 목소리(M2, BK 12/10 유지, 받아쓰기 검사 포함: pipeline.raksil_voice)
→ 입모양(음성 파형에서 프레임마다 열림·동그람) → Remotion PlayLong(2D 캐릭터 '후드' + 게임 화면 + 자막) → FFmpeg(BGM·효과음·-14 LUFS).
기존 raksil_voice / raksil_longform 코드는 고치지 않고 함수만 가져다 쓴다(그 스레드 소유).

규칙: 숫자는 녹화 진행 기록의 실제 값만, 화면·음성에 사이트 주소·권유 없음(BK 12/11), 첫 3초 = 목소리 훅 + 화면 훅 + 재미 순간.
구독 부탁은 반드시 강하게(BK 12/11 22:40): 구독 장면(kind "subscribe" 또는 "cta": true) 두 번 이상 —
중간(마지막 판 앞)에 한 번, 맨 끝 장면에 한 번. BK 문구 SUB_LINE 을 그대로 말한다. 지키지 않으면 만들지 않는다(check_subscribe).
사용: python tools/video-oss/raksil_play.py <대본.json> <녹화 상위폴더> <출력.mp4>
"""
from __future__ import annotations

import json
import pathlib
import shutil
import subprocess
import sys

HERE = pathlib.Path(__file__).resolve().parent
REPO = HERE.parent.parent
RM = HERE / "remotion"
sys.path.insert(0, str(REPO / "src"))
sys.path.insert(0, str(HERE))

FPS = 30
SR = 44100
SUB_LINE = "소소하지만 게임을 만들어서 여러분과 오랫동안 공유하고 싶습니다!"  # BK 12/11 문구 그대로


def check_subscribe(script: dict) -> list[str]:
    """롱폼 구독 부탁 규칙(BK 12/11)을 어긴 곳을 돌려준다. 빈 목록이면 통과."""
    parts = script.get("parts", [])
    cta = [i for i, p in enumerate(parts) if p.get("kind") == "subscribe" or p.get("cta")]
    rounds = [i for i, p in enumerate(parts) if p.get("kind") == "round"]
    bad = []
    if not cta or cta[-1] != len(parts) - 1:
        bad.append("맨 끝 장면이 구독 부탁이 아님")
    if not rounds or not any(i < rounds[-1] for i in cta):
        bad.append("마지막 판 앞에 구독 부탁 장면이 없음")
    texts = [ln.get("text", "") for i in cta for ln in parts[i].get("lines", [])]
    if SUB_LINE not in texts:
        bad.append(f"BK 문구가 대사에 없음: {SUB_LINE}")
    for i in cta:
        if not any("구독" in ln.get("text", "") for ln in parts[i].get("lines", [])):
            bad.append(f"{i}번 구독 장면 대사에 '구독'이 없음")
    return bad


def stat_text(game: str, row: dict) -> str | None:
    """진행 표시(실제 기록만)."""
    if game == "tower":
        s = f"{row.get('floors', 0)}층"
        return s + (f" · 퍼펙트 ×{row['combo']}" if row.get("combo", 0) >= 2 else "")
    if game == "dodge":
        return f"{row.get('score', 0)}점 · {row.get('sec', 0)}초"
    if "score" in row:
        return f"{row['score']}점"
    return None


def stats_for(game: str, timeline: list[dict], start: float, dur: float) -> list[dict]:
    out, prev = [], None
    for row in timeline:
        t = row["f"] / FPS - start
        if t < 0 or t > dur:
            continue
        s = stat_text(game, row)
        if s and s != prev:
            out.append({"t": round(t, 2), "text": s})
            prev = s
    return out


def mouth_track(buf, total_frames: int):
    """음성 → 프레임별 입 열림(0~1)과 동그람(0~1). 크기(RMS)로 열고, 0을 지나는 횟수가 적으면(ㅗ·ㅜ 같은 낮은 소리) 동그랗게."""
    import numpy as np
    hop = SR // FPS
    n = total_frames
    rms = np.zeros(n)
    zcr = np.zeros(n)
    for i in range(n):
        x = buf[i * hop:(i + 1) * hop + hop // 2]
        if len(x) == 0:
            continue
        rms[i] = float(np.sqrt(np.mean(x * x)))
        zcr[i] = float(np.mean(np.abs(np.diff(np.sign(x))) > 0)) if len(x) > 1 else 0
    ref = np.percentile(rms[rms > 1e-4], 92) if (rms > 1e-4).any() else 1
    raw = np.clip((rms / max(ref, 1e-6)) ** 0.75 * 1.05, 0, 1)
    raw[rms < ref * 0.08] = 0
    # 빨리 열고 조금 천천히 닫기(덜컥거림 줄이기)
    op = np.zeros(n)
    for i in range(n):
        prev = op[i - 1] if i else 0
        op[i] = raw[i] if raw[i] > prev else prev * 0.55 + raw[i] * 0.45
    rd = np.clip(1 - (zcr - 0.04) / 0.18, 0, 1)
    return [round(float(v), 2) for v in op], [round(float(v), 2) for v in rd]


def run(cmd: list[str], cwd: pathlib.Path | None = None) -> None:
    subprocess.run(cmd, cwd=cwd, check=True)


def main() -> None:
    import numpy as np
    from pipeline import raksil_voice as rv
    from raksil_hook import browser_flag

    script = json.loads(pathlib.Path(sys.argv[1]).read_text(encoding="utf-8"))
    bad = check_subscribe(script)
    if bad:
        sys.exit("구독 부탁 규칙(BK 12/11) 위반: " + " / ".join(bad))
    recs = pathlib.Path(sys.argv[2]).resolve()
    out = pathlib.Path(sys.argv[3]).resolve()
    pub = RM / "public"
    (pub / "rec").mkdir(parents=True, exist_ok=True)
    (pub / "fonts").mkdir(parents=True, exist_ok=True)
    woff = RM / "node_modules/pretendard/dist/web/static/woff2"
    for f in ("Pretendard-SemiBold.woff2", "Pretendard-ExtraBold.woff2"):
        shutil.copy(woff / f, pub / "fonts" / f)
    shutil.copy(REPO / "config/fonts/GowunBatang-Bold.ttf", pub / "fonts/GowunBatang-Bold.ttf")

    infos: dict[str, dict] = {}

    def video_of(game: str) -> str:
        if game not in infos:
            rec = recs / game
            infos[game] = json.loads((rec / "info.json").read_text(encoding="utf-8"))
            v = pub / "rec" / f"long-{game}.mp4"
            info = infos[game]
            w, h = (1920, 1080) if (info.get("view") or [540, 960])[0] > (info.get("view") or [540, 960])[1] else (1080, 1920)
            run(["ffmpeg", "-v", "error", "-y", "-framerate", str(FPS), "-i", str(rec / "f%05d.jpg"),
                 "-vf", f"scale={w}:{h}:force_original_aspect_ratio=decrease,pad={w}:{h}:(ow-iw)/2:(oh-ih)/2",
                 "-c:v", "libx264", "-crf", "16", "-pix_fmt", "yuv420p", str(v)])
        return f"rec/long-{game}.mp4"

    segs, lines, moods, sfx = [], [], [], []
    cur = 0  # 프레임
    for part in script["parts"]:
        dur = int(round(part["dur"] * FPS))
        seg = {"kind": part["kind"], "from": cur, "dur": dur}
        if part.get("cta") or part["kind"] == "subscribe":
            seg["cta"] = True
        for k in ("title", "sub"):
            if part.get(k):
                seg[k] = part[k]
        if part.get("game"):
            g = part["game"]
            seg["video"] = video_of(g)
            seg["videoFrom"] = int(round(part.get("at", 0) * FPS))
            info = infos[g]
            seg["wide"] = (info.get("view") or [540, 960])[0] > (info.get("view") or [540, 960])[1]
            if part["kind"] == "round":
                seg["stats"] = stats_for(g, info["timeline"], part.get("at", 0), part["dur"])
                seg["punches"] = part.get("punches", [])
        segs.append(seg)
        t0 = cur / FPS
        for ln in part.get("lines", []):
            lines.append({"t": round(t0 + ln["t"], 2), "text": ln["text"], "mood": ln.get("mood"), "soft": ln.get("soft", False)})
        for m in part.get("moods", []):
            moods.append({"t": round(t0 + m["t"], 2), "mood": m["mood"]})
        for s in part.get("sfx", []):
            sfx.append((t0 + s["t"], s["kind"]))
        if part.get("auto_sfx") and part.get("game"):
            # 기록 값이 오를 때 탭, 게임이 끝나면(mode=over) 툭 — 실제 진행 기록 기준
            key, prev, ended = part["auto_sfx"], None, False
            for row in infos[part["game"]]["timeline"]:
                tt = row["f"] / FPS - part.get("at", 0)
                if tt < 0 or tt > part["dur"]:
                    prev = row.get(key, prev)
                    continue
                v = row.get(key)
                if prev is not None and v is not None and v > prev:
                    sfx.append((t0 + tt, "tap"))
                if row.get("mode") == "over" and not ended:
                    sfx.append((t0 + tt, "thud")); ended = True
                prev = v
        cur += dur
    total = cur
    secs = total / FPS

    # 목소리 (실제로 들어간 줄만 자막·표정에 쓴다)
    voice, placed = rv.voice_track([{"t": l["t"], "text": l["text"]} for l in lines], secs)
    byt = {l["text"]: l for l in lines}
    cap = []
    for p in placed:
        src = byt.get(p["text"], {})
        cap.append({"t": p["t"], "end": p["end"], "text": p["text"], "soft": bool(src.get("soft"))})
        if src.get("mood"):
            moods.append({"t": p["t"], "mood": src["mood"]})
    moods.sort(key=lambda m: m["t"])
    mouth, rnd = mouth_track(voice, total)
    work = RM / "out"
    work.mkdir(exist_ok=True)
    rv.write_wav(voice, work / "long.voice.wav")
    props = {"durationInFrames": total, "segs": segs, "lines": cap, "mouth": mouth, "round": rnd, "moods": moods}
    (work / "long.props.json").write_text(json.dumps(props, ensure_ascii=False), encoding="utf-8")
    dropped = [l["text"] for l in lines if l["text"] not in {p["text"] for p in placed}]
    print(json.dumps({"secs": round(secs, 1), "lines": len(lines), "placed": len(placed), "dropped": dropped}, ensure_ascii=False))
    cta_lost = [t for t in dropped if "구독" in t or t == SUB_LINE]
    if cta_lost:
        sys.exit(f"구독 부탁 대사가 목소리에서 빠짐(BK 12/11 규칙): {cta_lost}")
    if "--props-only" in sys.argv:
        return

    silent = work / "long.silent.mp4"
    run(["npx", "remotion", "render", "src/index.ts", "PlayLong", str(silent), f"--props={work / 'long.props.json'}",
         "--license-key=free-license", "--codec=h264", "--crf=18", "--log=warn", *browser_flag()], cwd=RM)

    # 효과음: 부드러운 탭(성공)·낮은 툭(실패) — herk 소리 규칙
    import math
    n = int(secs * SR)
    fx = np.zeros(n, dtype=np.float32)
    for t, kind in sfx:
        s = int(t * SR)
        if kind == "tap":
            m = int(0.09 * SR); x = np.arange(m) / SR
            w = 0.2 * np.exp(-x * 55) * np.minimum(1, x * 900) * (np.sin(2 * math.pi * 990 * x) + 0.35 * np.sin(2 * math.pi * 1990 * x))
        else:
            m = int(0.32 * SR); x = np.arange(m) / SR
            fr = 120 - 70 * np.minimum(1, x / 0.25)
            w = 0.45 * np.exp(-x * 11) * np.minimum(1, x * 600) * np.sin(2 * math.pi * np.cumsum(fr) / SR)
        j = min(n, s + m)
        fx[s:j] += w[: j - s].astype(np.float32)
    rv.write_wav(fx, work / "long.sfx.wav")

    bgm = script.get("bgm", str(REPO / "media/bgm/raksil/insert-coin.mp3"))
    flt = (f"[1:a]aloop=loop=-1:size=2e9,atrim=0:{secs:.3f},asetpts=PTS-STARTPTS,volume=0.16,afade=t=in:d=1,afade=t=out:st={max(0, secs - 3):.2f}:d=3[m];"
           "[2:a]aformat=channel_layouts=stereo,asplit=2[v][v2];[3:a]aformat=channel_layouts=stereo[s];"
           "[m][v]sidechaincompress=threshold=0.05:ratio=6:attack=20:release=300[md];"
           "[md][v2][s]amix=inputs=3:normalize=0,loudnorm=I=-14:TP=-1.5:LRA=11,aresample=48000[a]")
    out.parent.mkdir(parents=True, exist_ok=True)
    run(["ffmpeg", "-v", "error", "-y", "-i", str(silent), "-i", bgm, "-i", str(work / "long.voice.wav"), "-i", str(work / "long.sfx.wav"),
         "-filter_complex", flt, "-map", "0:v", "-map", "[a]", "-c:v", "copy", "-c:a", "aac", "-b:a", "192k",
         "-t", f"{secs:.3f}", "-movflags", "+faststart", str(work / "long.mix.mp4")])
    # 긴 영상은 loudnorm 한 번으로 -14 에 못 미친다 → 재서 모자란 만큼 올리고 리미터(참 피크 -1.5)
    import re
    meas = subprocess.run(["ffmpeg", "-hide_banner", "-i", str(work / "long.mix.mp4"), "-af", "ebur128", "-f", "null", "-"],
                          capture_output=True, text=True).stderr
    m = re.findall(r"I:\s+(-?[\d.]+) LUFS", meas)
    gain = (-14.0 - float(m[-1])) if m else 0.0
    run(["ffmpeg", "-v", "error", "-y", "-i", str(work / "long.mix.mp4"), "-c:v", "copy",
         "-af", f"volume={gain:.2f}dB,alimiter=limit=0.84:level=false", "-c:a", "aac", "-b:a", "192k",
         "-movflags", "+faststart", str(out)])
    print(json.dumps({"out": str(out), "gain_db": round(gain, 1)}, ensure_ascii=False))


if __name__ == "__main__":
    main()
