"""감독관 검수용 영상 프레임 뽑기 (AGENTS 0-17, .claude/agents/supervisor.md).

감독관은 영상을 '눈으로' 본다. 서브에이전트는 영상을 재생할 수 없으니 프레임을 그림으로 뽑아 준다.

    python tools/supervisor_frames.py 영상.mp4 --out 폴더

폴더에 남는 것:
- f_00.0s.jpg … : 0·0.5·1·1.5·2·3초(첫 3초 훅), 가운데, 끝 0.5초, 마지막 프레임
- sheet_start.jpg : 0~3초 6장 한 줄 모음
- sheet_all.jpg   : 전체 길이 고르게 12장 모음(롱폼은 늘어지는 구간 찾기)
- seam.jpg        : 끝 프레임 | 첫 프레임 나란히(반복 이음새)
- check.json      : 쇼츠면 pipeline.shorts_check 결과(길이·멈춤·이음새·0초 소리) + 길이
"""
from __future__ import annotations

import argparse
import json
import pathlib
import subprocess
import sys

START_POINTS = (0.0, 0.5, 1.0, 1.5, 2.0, 3.0)
SHORTS_MAX = 60.0   # 이보다 짧으면 쇼츠로 보고 shorts_check 를 함께 돌림


def _run(*args) -> str:
    p = subprocess.run([str(a) for a in args], capture_output=True, text=True)
    return (p.stdout or "") + (p.stderr or "")


def duration(path) -> float:
    out = _run("ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", path).strip()
    try:
        return float(out.splitlines()[0])
    except (ValueError, IndexError):
        return 0.0


def points(total: float) -> list[float]:
    """뽑을 시각들(초). 영상 길이 밖은 버리고, 끝은 마지막 프레임 바로 앞."""
    last = max(total - 0.05, 0.0)
    pts = [t for t in START_POINTS if t < total]
    pts += [total / 2, max(total - 0.5, 0.0), last]
    return sorted({round(t, 2) for t in pts})


def grab(path, at: float, dst: pathlib.Path, width: int = 540) -> bool:
    _run("ffmpeg", "-y", "-v", "error", "-ss", f"{at:.2f}", "-i", path, "-frames:v", "1",
         "-vf", f"scale={width}:-2", "-q:v", "3", dst)
    return dst.exists()


def sheet(path, total: float, n: int, dst: pathlib.Path, start_only: bool = False) -> bool:
    """n 장을 한 장으로. start_only 면 0~3초 구간만."""
    span = min(total, 3.0) if start_only else total
    fps = n / span if span > 0 else 1
    cols = 6 if start_only else 4
    rows = -(-n // cols)
    trim = f"trim=0:{span:.2f}," if start_only else ""
    _run("ffmpeg", "-y", "-v", "error", "-i", path, "-frames:v", "1",
         "-vf", f"{trim}fps={fps:.4f},scale=360:-2,tile={cols}x{rows}", "-q:v", "3", dst)
    return dst.exists()


def seam(path, total: float, dst: pathlib.Path) -> bool:
    end = max(total - 0.05, 0.0)
    _run("ffmpeg", "-y", "-v", "error", "-ss", f"{end:.2f}", "-i", path, "-ss", "0", "-i", path,
         "-filter_complex", "[0:v]trim=end_frame=1,scale=540:-2[a];[1:v]trim=end_frame=1,scale=540:-2[b];[a][b]hstack",
         "-frames:v", "1", "-q:v", "3", dst)
    return dst.exists()


def run(path, out) -> dict:
    path = pathlib.Path(path)
    out = pathlib.Path(out)
    out.mkdir(parents=True, exist_ok=True)
    total = duration(path)
    files = [f"f_{t:05.1f}s.jpg" for t in points(total) if grab(path, t, out / f"f_{t:05.1f}s.jpg")]
    for name, ok in (("sheet_start.jpg", sheet(path, total, 6, out / "sheet_start.jpg", True)),
                     ("sheet_all.jpg", sheet(path, total, 12, out / "sheet_all.jpg")),
                     ("seam.jpg", seam(path, total, out / "seam.jpg"))):
        if ok:
            files.append(name)
    report = {"file": str(path), "secs": round(total, 2), "frames": files}
    if 0 < total <= SHORTS_MAX:
        sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[1] / "src"))
        from pipeline import shorts_check
        report["shorts_check"] = shorts_check.check(path)
    (out / "check.json").write_text(json.dumps(report, ensure_ascii=False, indent=1), encoding="utf-8")
    return report


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("video")
    ap.add_argument("--out", default="supervisor_frames")
    a = ap.parse_args()
    print(json.dumps(run(a.video, a.out), ensure_ascii=False))
