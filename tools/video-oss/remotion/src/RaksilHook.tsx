// 5락실 게임 쇼츠 연출층 (2026-12-11, BK '6개 사용하고 만들어줘요').
// 바탕: 실제 봇 녹화(scripts/game_rec.js). 그 위에
//  - 첫 2초 훅: bang-motion 의 '살아 있는 글자'(글자마다 아래에서 올라오며 흐림→선명, 한 단어만 형광펜 강조, 끝에 위로 빠짐)
//  - 자막: herk-edit-kit 규칙(1~3단어 덩어리, 같은 어두운 상자 + 얇은 밝은 테두리, 튀는 애니 없이 바로 교체, 부드러운 말 하나만 명조 강조)
//  - 카메라: herk '모든 장면은 움직인다'(느린 밀기) + video-shotcraft 'crash-zoom-punch'(고비마다 짧게 확 당김), 실패 순간 흔들림
//  - 끝 0.4초는 녹화 첫 장면으로 겹쳐 넘어가 처음과 이어진다(루프, 끝 카드 없음: docs/SHORTS_GROWTH.md 루프 규칙)
// Remotion 규칙: CSS 애니 금지, 모든 움직임은 프레임에서 계산(remotion-best-practices).
import {loadFont} from '@remotion/fonts';
import React from 'react';
import {
  AbsoluteFill,
  Easing,
  interpolate,
  OffthreadVideo,
  Sequence,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';

loadFont({family: 'Pretendard', url: staticFile('fonts/Pretendard-SemiBold.woff2'), weight: '600'});
loadFont({family: 'Pretendard', url: staticFile('fonts/Pretendard-ExtraBold.woff2'), weight: '800'});
loadFont({family: 'Gowun Batang', url: staticFile('fonts/GowunBatang-Bold.ttf'), weight: '700'});

export type HookLine = {text: string; hl?: string; size?: number; weight?: number};
export type Beat = {t: number; text: string; soft?: boolean};
export type HookProps = {
  video: string;
  durationInFrames: number;
  hook: HookLine[];
  hookUntil: number; // 초
  beats: Beat[]; // 자막 덩어리(시작 초). 다음 덩어리가 오면 바로 교체
  punches: number[]; // 확 당기는 순간(초)
  miss: number | null; // 흔들림(초)
  focusY: number; // 당길 때 중심(0~1, 화면 세로 비율)
  capY: number; // 자막 세로 위치(px, 위에서)
  hookY: number; // 훅 첫 줄 위치(px)
  accent: string;
  loopFrames: number;
};

export const defaultHookProps: HookProps = {
  video: 'rec/tower.mp4',
  durationInFrames: 390,
  hook: [
    {text: '봇은 퍼펙트', size: 104},
    {text: '몇 번까지 갈까?', hl: '몇 번', size: 120},
  ],
  hookUntil: 2.2,
  beats: [],
  punches: [],
  miss: null,
  focusY: 0.42,
  capY: 600,
  hookY: 430,
  accent: '#ffd640',
  loopFrames: 12,
};

const OUT_EASE = Easing.bezier(0.16, 1, 0.3, 1); // power4.out 근사
const IN_EASE = Easing.bezier(0.55, 0, 1, 0.45); // power2.in 근사

const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;

// bang-motion inUp: 글자마다 yPercent 60→0, scaleY 1.45→1, 투명→보임, 줄 전체 흐림 30px→0
const KineticLine: React.FC<{line: HookLine; at: number; outAt: number; y: number; accent: string; dir: 1 | -1}> = ({
  line,
  at,
  outAt,
  y,
  accent,
  dir,
}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const st = 0.03 * fps; // 글자 간격
  const dur = 0.8 * fps;
  const chars = Array.from(line.text);
  const hlStart = line.hl ? line.text.indexOf(line.hl) : -1;
  const hlEnd = hlStart >= 0 ? hlStart + Array.from(line.hl!).length : -1;
  const blur = interpolate(frame, [at, at + dur], [30, 0], {...clamp, easing: OUT_EASE});
  const outP = interpolate(frame, [outAt, outAt + 0.4 * fps], [0, 1], {...clamp, easing: IN_EASE});
  const outBlur = outP * 40;
  // 형광펜: 글자가 다 올라온 뒤 0.45초에 왼쪽에서 그어진다
  const markP = interpolate(frame, [at + 0.45 * fps, at + 0.95 * fps], [0, 1], {...clamp, easing: OUT_EASE});

  const renderChar = (c: string, i: number) => {
    const s = at + i * st;
    const p = interpolate(frame, [s, s + dur], [0, 1], {...clamp, easing: OUT_EASE});
    const o = interpolate(frame, [outAt + i * 0.01 * fps, outAt + i * 0.01 * fps + 0.35 * fps], [0, 1], {...clamp, easing: IN_EASE});
    return (
      <span
        key={i}
        style={{
          display: 'inline-block',
          whiteSpace: 'pre',
          opacity: p * (1 - o),
          transform: `translateY(${(1 - p) * 60 * dir - o * 70}%) scaleY(${1 + (1 - p) * 0.45})`,
          transformOrigin: '50% 100%',
        }}
      >
        {c}
      </span>
    );
  };

  const before = chars.slice(0, hlStart >= 0 ? hlStart : chars.length);
  const hl = hlStart >= 0 ? chars.slice(hlStart, hlEnd) : [];
  const after = hlStart >= 0 ? chars.slice(hlEnd) : [];

  return (
    <div
      style={{
        position: 'absolute',
        top: y,
        left: 0,
        right: 0,
        textAlign: 'center',
        fontFamily: 'Pretendard',
        fontWeight: line.weight ?? 800,
        fontSize: line.size ?? 110,
        letterSpacing: '-0.02em',
        lineHeight: 1.1,
        color: '#fff',
        textShadow: '0 6px 30px rgba(0,0,0,.55), 0 2px 0 rgba(0,0,0,.35)',
        filter: `blur(${(blur + outBlur) / 3}px)`,
      }}
    >
      {before.map((c, i) => renderChar(c, i))}
      {hl.length > 0 && (
        // 형광펜: 배경 그라데이션 폭으로 왼쪽에서 긋는다(글자 뒤, 아래쪽 절반)
        <span
          style={{
            display: 'inline-block',
            padding: '0 0.06em',
            backgroundImage: `linear-gradient(${accent}aa, ${accent}aa)`,
            backgroundRepeat: 'no-repeat',
            backgroundPosition: '0 72%',
            backgroundSize: `${markP * 100}% ${0.42 * (1 - outP)}em`,
            opacity: 1,
          }}
        >
          {hl.map((c, i) => renderChar(c, hlStart + i))}
        </span>
      )}
      {after.map((c, i) => renderChar(c, hlEnd + i))}
    </div>
  );
};

// herk 자막: 같은 상자, 바로 교체(튀는 애니 없음), 말보다 2프레임 먼저
const Captions: React.FC<{beats: Beat[]; y: number; endAt: number}> = ({beats, y, endAt}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const cur = [...beats].reverse().find((b) => frame >= b.t * fps - 2);
  if (!cur || frame >= endAt) return null;
  return (
    <div style={{position: 'absolute', top: y, left: 0, right: 0, display: 'flex', justifyContent: 'center'}}>
      <div
        style={{
          padding: '18px 34px 22px',
          borderRadius: 22,
          background: 'rgba(12,10,24,.82)',
          border: '2.5px solid rgba(255,255,255,.38)',
          boxShadow: '0 10px 40px rgba(0,0,0,.35)',
          color: '#fff',
          fontFamily: cur.soft ? 'Gowun Batang' : 'Pretendard',
          fontWeight: cur.soft ? 700 : 800,
          fontSize: cur.soft ? 84 : 76,
          letterSpacing: cur.soft ? '0' : '-0.02em',
          lineHeight: 1.15,
          whiteSpace: 'nowrap',
        }}
      >
        {cur.text}
      </div>
    </div>
  );
};

export const RaksilHook: React.FC<HookProps> = (p) => {
  const frame = useCurrentFrame();
  const {fps, durationInFrames: D} = useVideoConfig();
  const T = D / fps;
  const t = frame / fps;

  // 카메라: 느린 밀기 + 고비마다 짧게 확 당김(지수 감쇠) + 실패 때 흔들림
  let scale = 1 + 0.045 * (t / T);
  for (const pt of p.punches) {
    const dt = t - pt;
    if (dt >= 0 && dt < 0.6) scale += 0.075 * Math.exp(-dt * 9) * Math.min(1, dt * 30);
  }
  let shakeX = 0;
  let shakeY = 0;
  let flash = 0;
  if (p.miss !== null) {
    const dt = t - p.miss;
    if (dt >= 0 && dt < 0.45) {
      const k = Math.exp(-dt * 8);
      shakeX = Math.sin(dt * 95) * 22 * k;
      shakeY = Math.cos(dt * 77) * 12 * k;
      flash = 0.35 * k;
    }
  }
  // 루프 이음: 마지막 loopFrames 동안 카메라를 처음 값(1.0)으로 되돌린다
  const loopStart = D - p.loopFrames;
  const loopP = interpolate(frame, [loopStart, D - 1], [0, 1], {...clamp, easing: Easing.inOut(Easing.cubic)});
  scale = scale * (1 - loopP) + 1 * loopP;

  const hookOut = p.hookUntil * fps;
  return (
    <AbsoluteFill style={{backgroundColor: '#0b0820'}}>
      <AbsoluteFill
        style={{
          transform: `translate(${shakeX}px, ${shakeY}px) scale(${scale})`,
          transformOrigin: `50% ${p.focusY * 100}%`,
        }}
      >
        <OffthreadVideo src={staticFile(p.video)} muted />
      </AbsoluteFill>
      {/* 끝 → 처음 이음: 녹화 첫 장면을 겹쳐 올린다 */}
      <Sequence from={loopStart} layout="none">
        <AbsoluteFill style={{opacity: loopP}}>
          <OffthreadVideo src={staticFile(p.video)} muted />
        </AbsoluteFill>
      </Sequence>
      <AbsoluteFill
        style={{
          background: 'radial-gradient(ellipse at 50% 50%, rgba(0,0,0,0) 55%, rgba(255,40,90,1) 120%)',
          opacity: flash,
        }}
      />
      {/* 훅 뒤 어둡게: 글자가 배경 위에서 읽히도록(bang-motion '배경은 글자에 양보') */}
      <AbsoluteFill
        style={{
          background: 'linear-gradient(180deg, rgba(8,6,22,.0) 15%, rgba(8,6,22,.55) 28%, rgba(8,6,22,.55) 40%, rgba(8,6,22,0) 52%)',
          opacity: interpolate(frame, [0, 6, hookOut, hookOut + 10], [0, 1, 1, 0], clamp),
        }}
      />
      {p.hook.map((line, i) => (
        <KineticLine
          key={i}
          line={line}
          at={i * 0.32 * fps}
          outAt={hookOut - (p.hook.length - 1 - i) * 0.05 * fps}
          y={p.hookY + i * 150}
          accent={p.accent}
          dir={i % 2 === 0 ? 1 : -1}
        />
      ))}
      <Captions beats={p.beats} y={p.capY} endAt={loopStart} />
    </AbsoluteFill>
  );
};
