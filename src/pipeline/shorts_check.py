"""쇼츠 올리기 전 자동 점검 (BK 12/10 '쇼츠 시청자 이탈이 없게' 기획안의 점검표 중 코드로 잴 수 있는 것).

기획안: https://claude.ai/artifact/MV4vHwTuSA5rAHK1AMtFtv · docs/DIRECTION.md 2-0 '쇼츠 이탈 점검표'.
코드로 재는 것: 3 길이(15초 이하) · 4 2초 넘게 멈춘 화면 없음 · 6 끝 프레임과 첫 프레임이 비슷함 · 9 0초부터 소리.
나머지(첫 장면의 힘, 첫 자막, 답 위치, 다시 볼 거리, 정직)는 사람·Claude 가 본다.

    python -m pipeline.shorts_check 영상.mp4   → JSON 한 줄 (ok, fails, 값)
"""
from __future__ import annotations

import json
import pathlib
import re
import subprocess
import sys

MAX_SECS = 15.0        # 점검표 3: 15초 이하
FREEZE_SECS = 2.0      # 점검표 4: 2초 넘게 그대로인 구간 없음
SEAM_MAX_DIFF = 0.18   # 점검표 6: 끝·첫 프레임 평균 밝기 차(0~1). 반복 이음새가 튀지 않을 정도
SOUND_BY = 0.5         # 점검표 9: 0.5초 안에 소리 시작
MUST = ("length",)     # 이것이 빠지면 올리지 않음(나머지는 경고)


def _run(*args) -> str:
    p = subprocess.run([str(a) for a in args], capture_output=True, text=True)
    return (p.stdout or "") + (p.stderr or "")


def duration(path) -> float:
    out = _run("ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", path).strip()
    try:
        return float(out.splitlines()[0])
    except (ValueError, IndexError):
        return 0.0


def freezes(log: str) -> list[float]:
    """ffmpeg freezedetect 기록 → 멈춘 구간 길이 목록."""
    return [float(x) for x in re.findall(r"freeze_duration:\s*([0-9.]+)", log)]


def first_sound(log: str, total: float) -> float:
    """silencedetect 기록 → 처음 소리가 나는 시각(맨 앞이 조용하지 않으면 0)."""
    m = re.search(r"silence_start:\s*(-?[0-9.]+)", log)
    if not m or float(m.group(1)) > 0.05:
        return 0.0
    e = re.search(r"silence_end:\s*([0-9.]+)", log)
    return float(e.group(1)) if e else total


def _frame(path, at: float):
    from PIL import Image
    import io
    raw = subprocess.run(["ffmpeg", "-v", "error", "-ss", f"{max(0.0, at):.3f}", "-i", str(path), "-frames:v", "1",
                          "-vf", "scale=96:170", "-f", "image2pipe", "-vcodec", "png", "-"], capture_output=True).stdout
    return Image.open(io.BytesIO(raw)).convert("L") if raw else None


def seam_diff(path, total: float) -> float | None:
    """첫 프레임과 마지막 프레임의 평균 밝기 차(0~1). 작을수록 반복 이음새가 매끄럽다."""
    a, b = _frame(path, 0.0), _frame(path, total - 0.05)
    if a is None or b is None:
        return None
    pa, pb = list(a.getdata()), list(b.getdata())
    return round(sum(abs(x - y) for x, y in zip(pa, pb)) / (255.0 * len(pa)), 3)


def judge(secs: float, frozen: list[float], sound_at: float, seam: float | None) -> dict:
    """잰 값 → 항목별 통과 여부. 순수 함수(테스트용)."""
    res = {
        "length": secs <= MAX_SECS + 0.05,
        "no_freeze": all(f <= FREEZE_SECS for f in frozen),
        "seam": seam is None or seam <= SEAM_MAX_DIFF,
        "sound_start": sound_at <= SOUND_BY,
    }
    fails = [k for k, v in res.items() if not v]
    return {"ok": not any(k in MUST for k in fails), "fails": fails, "secs": round(secs, 2),
            "longest_freeze": max(frozen, default=0.0), "seam_diff": seam, "sound_at": round(sound_at, 2)}


def check(path) -> dict:
    path = pathlib.Path(path)
    secs = duration(path)
    log = _run("ffmpeg", "-v", "info", "-i", path, "-vf", f"freezedetect=n=0.003:d={FREEZE_SECS}",
               "-af", "silencedetect=n=-45dB:d=0.3", "-f", "null", "-")
    sound_at = first_sound(log, secs) if "Audio:" in log else secs   # 소리 트랙이 없으면 끝까지 무음
    return judge(secs, freezes(log), sound_at, seam_diff(path, secs))


if __name__ == "__main__":
    for p in sys.argv[1:]:
        print(json.dumps({"file": p, **check(p)}, ensure_ascii=False))
