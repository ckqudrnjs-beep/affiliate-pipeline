"""ACE-Step 1.5 로 '이어 붙여도 티 안 나는(루프)' 연주곡 BGM 을 만든다.

쓰는 법 (ACE-Step 1.5 를 먼저 설치: docs/ACE_STEP.md):

    python tools/ace-step/bgm_gen.py \
        --prompt "cheerful chiptune arcade game music, bouncy bass, no vocals" \
        --bpm 120 --bars 16 --out out/arcade-120.wav

- 가사 없는 연주곡만 만든다(instrumental).
- 길이는 마디 수(--bars, 4/4 박자)로 정해서 BPM 과 딱 맞는다. --seconds 를 주면 그 길이에 가장 가까운 마디 수로 맞춘다.
- --loop(기본 켬): 한 마디 더 길게 만들고 끝을 처음과 겹쳐(크로스페이드) 반복 재생해도 끊기는 소리가 없게 한다.
- --lufs: ffmpeg 가 있으면 음량을 맞춘다(기본 -16 LUFS, 쇼츠에 섞을 때는 src/pipeline/bgm.py 가 다시 맞춘다).
- 언어 모델(LM)은 끄고 DiT 만 쓴다(그래픽카드 4GB 이상, 혹은 CPU 로 느리게).

ACE-Step 코드·모델은 MIT 라이선스, 만든 곡은 상업 이용 가능(모델 카드 'Commercial-Ready').
"""
from __future__ import annotations

import argparse
import json
import os
import shutil
import subprocess
import sys
import time
from pathlib import Path


def bars_for(seconds: float, bpm: float, beats_per_bar: int = 4) -> int:
    bar = beats_per_bar * 60.0 / bpm
    return max(1, round(seconds / bar))


def make_loop(wave, sr: int, loop_len: int, xfade: int):
    """wave: (channels, samples) numpy, 길이 >= loop_len + xfade.

    결과 길이 = loop_len. 앞 xfade 구간에 원래 끝부분(loop_len 이후)을 섞어
    마지막 샘플 → 첫 샘플로 이어질 때 자연스럽게 넘어간다.
    """
    import numpy as np

    out = wave[:, :loop_len].copy()
    tail = wave[:, loop_len:loop_len + xfade]
    n = tail.shape[1]
    if n == 0:
        return out
    t = np.linspace(0.0, 1.0, n, dtype=np.float32)
    fade_in = np.sin(t * np.pi / 2) ** 2  # equal-power 비슷하게
    fade_out = 1.0 - fade_in
    out[:, :n] = out[:, :n] * fade_in + tail * fade_out
    return out


def loudnorm(path: Path, lufs: float) -> bool:
    ff = shutil.which("ffmpeg")
    if not ff:
        print("[bgm_gen] ffmpeg 없음 → 음량 맞추기 건너뜀")
        return False
    tmp = path.with_suffix(".norm" + path.suffix)
    cmd = [ff, "-y", "-loglevel", "error", "-i", str(path),
           "-af", f"loudnorm=I={lufs}:TP=-1.5:LRA=11", "-ar", "48000", str(tmp)]
    subprocess.run(cmd, check=True)
    tmp.replace(path)
    return True


def main(argv=None) -> int:
    ap = argparse.ArgumentParser(description="ACE-Step 1.5 루프 BGM 생성")
    ap.add_argument("--prompt", required=True, help="영어 묘사 권장: 장르, 분위기, 악기, 'no vocals'")
    ap.add_argument("--bpm", type=int, required=True)
    g = ap.add_mutually_exclusive_group()
    g.add_argument("--bars", type=int, help="4/4 마디 수 (예: 16)")
    g.add_argument("--seconds", type=float, help="원하는 길이(초) → 가장 가까운 마디 수로 맞춤")
    ap.add_argument("--key", default="", help='예: "C Major", "A minor" (비우면 자동)')
    ap.add_argument("--out", required=True, help=".wav 또는 .mp3/.flac")
    ap.add_argument("--seed", type=int, default=-1)
    ap.add_argument("--count", type=int, default=1, help="후보 몇 곡 (seed 를 1씩 바꿈)")
    ap.add_argument("--no-loop", action="store_true", help="루프 처리 안 함")
    ap.add_argument("--xfade", type=float, default=0.5, help="루프 겹침 길이(초)")
    ap.add_argument("--lufs", type=float, default=-16.0, help="음량 목표, 0 이면 안 맞춤")
    ap.add_argument("--model", default="acestep-v15-turbo",
                    help="acestep-v15-turbo(기본, 8단계) / acestep-v15-xl-turbo(그래픽카드 12GB+)")
    ap.add_argument("--steps", type=int, default=8)
    ap.add_argument("--device", default="auto", help="auto / cuda / cpu / mps")
    ap.add_argument("--acestep-home", default=os.environ.get("ACESTEP_HOME", ""),
                    help="ACE-Step-1.5 저장소 폴더 (checkpoints/ 가 그 안에 생김). 환경변수 ACESTEP_HOME 도 됨")
    args = ap.parse_args(argv)

    home = Path(args.acestep_home or ".").resolve()
    if not (home / "acestep").is_dir():
        print(f"[bgm_gen] ACE-Step 폴더를 못 찾음: {home} (--acestep-home 또는 ACESTEP_HOME)")
        return 2
    sys.path.insert(0, str(home))
    if args.device == "cpu":
        # CPU 램 15GB 에서 VAE 디코드가 메모리 부족으로 죽음 → 작은 조각으로 디코드
        os.environ.setdefault("ACESTEP_VAE_DECODE_CHUNK_SIZE", "64")

    import numpy as np
    import soundfile as sf
    from acestep.handler import AceStepHandler
    from acestep.inference import GenerationConfig, GenerationParams, generate_music

    bars = args.bars or bars_for(args.seconds or 30.0, args.bpm)
    bar_sec = 4 * 60.0 / args.bpm
    loop_sec = bars * bar_sec
    loop = not args.no_loop
    # 모델은 곡 끝(마지막 1~2초)을 조용히 끝내므로, 루프면 두 마디 + 4초 더 길게 만들어
    # 아직 연주가 이어지는 부분을 처음에 겹친다. 모델 최소 길이 10초.
    gen_sec = max(10.0, loop_sec + ((2 * bar_sec + 4.0) if loop else 2.0))

    t0 = time.time()
    dit = AceStepHandler()
    status, ok = dit.initialize_service(
        project_root=str(home), config_path=args.model, device=args.device,
        offload_to_cpu=False, prefer_source="huggingface",
    )
    if not ok:
        print(f"[bgm_gen] 모델 준비 실패: {status}")
        return 3
    t_load = time.time() - t0
    print(f"[bgm_gen] 모델 준비 {t_load:.0f}s, device={dit.device}")

    out = Path(args.out)
    out.parent.mkdir(parents=True, exist_ok=True)
    work = out.parent / (out.stem + "_raw")
    work.mkdir(exist_ok=True)
    made = []
    for i in range(args.count):
        seed = args.seed + i if args.seed >= 0 else -1
        params = GenerationParams(
            task_type="text2music",
            caption=args.prompt,
            lyrics="[Instrumental]",
            instrumental=True,
            bpm=args.bpm,
            keyscale=args.key,
            timesignature="4",
            duration=gen_sec,
            inference_steps=args.steps,
            shift=3.0 if "turbo" in args.model else 1.0,
            seed=seed,
            thinking=False,
            use_cot_metas=False,
            use_cot_caption=False,
            use_cot_language=False,
        )
        cfg = GenerationConfig(batch_size=1, audio_format="wav",
                               use_random_seed=seed < 0, seeds=[seed] if seed >= 0 else None)
        t1 = time.time()
        res = generate_music(dit, None, params, cfg, save_dir=str(work))
        t_gen = time.time() - t1
        if not res.success or not res.audios:
            print(f"[bgm_gen] 생성 실패: {res.error}")
            return 4
        raw = Path(res.audios[0]["path"])
        used_seed = res.audios[0].get("params", {}).get("seed", seed)
        wave, sr = sf.read(str(raw), always_2d=True)
        wave = wave.T.astype(np.float32)  # (ch, n)
        if loop:
            n_loop = int(round(loop_sec * sr))
            n_x = int(round(args.xfade * sr))
            if wave.shape[1] < n_loop + n_x:
                print("[bgm_gen] 생성 길이가 모자라 루프 없이 저장")
                final = wave[:, :n_loop]
            else:
                final = make_loop(wave, sr, n_loop, n_x)
                tail = wave[:, n_loop:n_loop + n_x]
                body = float(np.sqrt((wave[:, :n_loop] ** 2).mean()))
                if float(np.sqrt((tail ** 2).mean())) < 0.3 * body:
                    print("[bgm_gen] 경고: 겹칠 끝부분이 너무 조용함(곡이 일찍 끝남) → 이음새가 들릴 수 있음, seed 를 바꿔 보세요")
        else:
            final = wave[:, : int(round(loop_sec * sr))]
        dst = out if args.count == 1 else out.with_name(f"{out.stem}-{i + 1}{out.suffix}")
        wav_dst = dst.with_suffix(".wav")
        sf.write(str(wav_dst), final.T, sr)
        if args.lufs:
            loudnorm(wav_dst, args.lufs)
        if dst.suffix.lower() != ".wav" and shutil.which("ffmpeg"):
            subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", str(wav_dst),
                            "-b:a", "192k", str(dst)], check=True)
            wav_dst.unlink()
        info = {"file": str(dst), "prompt": args.prompt, "bpm": args.bpm, "bars": bars,
                "seconds": round(loop_sec, 3), "loop": loop, "seed": used_seed,
                "model": args.model, "device": str(dit.device),
                "gen_seconds": round(t_gen, 1), "load_seconds": round(t_load, 1),
                "license": "ACE-Step 1.5 (MIT), output commercial use OK"}
        dst.with_suffix(".json").write_text(json.dumps(info, ensure_ascii=False, indent=1), encoding="utf-8")
        made.append(info)
        print(f"[bgm_gen] {dst} ({loop_sec:.1f}s, {bars}마디, seed {used_seed}) 생성 {t_gen:.0f}s")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
